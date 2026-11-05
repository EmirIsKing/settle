import { Near } from "near-kit";
import { CONFIG } from "../src/lib/config.js";

async function queryRpcTx(txHash, senderAccountId) {
  const res = await fetch("https://rpc.testnet.near.org", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: "dontcare",
      method: "tx",
      params: {
        tx_hash: txHash,
        sender_account_id: senderAccountId,
      },
    }),
  });
  return await res.json();
}

async function main() {
  console.log("=== On-Chain Test: Duplicate Receipt Hash Rejection & Control Test ===");
  console.log(`Contract : ${CONFIG.settleContractId}`);
  console.log(`Freelancer: ${CONFIG.freelancerAccountId}`);
  console.log(`Oracle   : ${CONFIG.oracleAccountId}`);

  const freelancerNear = new Near({
    network: "testnet",
    privateKey: CONFIG.freelancerPrivateKey,
    defaultSignerId: CONFIG.freelancerAccountId,
  });

  const oracleNear = new Near({
    network: "testnet",
    privateKey: CONFIG.oraclePrivateKey,
    defaultSignerId: CONFIG.oracleAccountId,
  });

  const testSuffix = Date.now().toString(36);
  const inv1 = `inv_test1_${testSuffix}`;
  const inv2 = `inv_test2_${testSuffix}`;
  const receiptA = `receipt_A_${testSuffix}`;
  const receiptB = `receipt_B_${testSuffix}`;

  console.log(`\n1. Recording invoice 1 on-chain: ${inv1}...`);
  await freelancerNear
    .transaction(CONFIG.freelancerAccountId)
    .functionCall(
      CONFIG.settleContractId,
      "record_invoice",
      {
        id: inv1,
        freelancer_id: CONFIG.freelancerAccountId,
        amount_usd_cents: 10000,
        description: "Invoice 1 for Duplicate Receipt Test",
      },
      { gas: "30 Tgas" }
    )
    .send();
  console.log(`Invoice 1 recorded successfully.`);

  console.log(`\n2. Recording invoice 2 on-chain: ${inv2}...`);
  await freelancerNear
    .transaction(CONFIG.freelancerAccountId)
    .functionCall(
      CONFIG.settleContractId,
      "record_invoice",
      {
        id: inv2,
        freelancer_id: CONFIG.freelancerAccountId,
        amount_usd_cents: 20000,
        description: "Invoice 2 for Duplicate Receipt Test",
      },
      { gas: "30 Tgas" }
    )
    .send();
  console.log(`Invoice 2 recorded successfully.`);

  console.log(`\n3. Oracle settling invoice 1 with receipt hash A: ${receiptA}...`);
  const settle1Tx = await oracleNear.call(
    CONFIG.settleContractId,
    "settle_invoice",
    {
      id: inv1,
      near_receipt_hash: receiptA,
      correlation_id: `corr_test1_${testSuffix}`,
      deposit_address: `0x_deposit1_${testSuffix}`,
      payer_chain_tx: `0x_tx1_${testSuffix}`,
      payer_chain: "Base",
    },
    { gas: "30 Tgas" }
  );
  const settle1Hash = settle1Tx.transaction?.hash || settle1Tx.transaction_outcome?.id;
  console.log(`Invoice 1 settled successfully! Tx Hash: ${settle1Hash}`);

  console.log(`\n4. Oracle attempting to settle invoice 2 with duplicate receipt hash A: ${receiptA}...`);
  const dupTxBuilder = oracleNear
    .transaction(CONFIG.oracleAccountId)
    .functionCall(
      CONFIG.settleContractId,
      "settle_invoice",
      {
        id: inv2,
        near_receipt_hash: receiptA,
        correlation_id: `corr_test2_${testSuffix}`,
        deposit_address: `0x_deposit2_${testSuffix}`,
        payer_chain_tx: `0x_tx2_${testSuffix}`,
        payer_chain: "Base",
      },
      { gas: "30 Tgas" }
    );
  await dupTxBuilder.sign();
  const dupTxHash = await dupTxBuilder.getHash();
  console.log(`Prepared duplicate settle transaction with hash: ${dupTxHash}`);

  let dupFailedAsExpected = false;
  try {
    await dupTxBuilder.send();
    console.error("ERROR: Duplicate receipt transaction was expected to FAIL, but succeeded!");
    process.exit(1);
  } catch (err) {
    dupFailedAsExpected = true;
    console.log(`\n[DUPLICATE REJECTION CONFIRMED]`);
    console.log(`Transaction ${dupTxHash} rejected on-chain as expected.`);
    console.log(`Client error: ${err.message}`);
  }

  if (dupFailedAsExpected) {
    console.log(`\nQuerying NEAR RPC for failed transaction ${dupTxHash}...`);
    // Allow brief propagation time for receipt execution indexing
    await new Promise((r) => setTimeout(r, 2500));
    const rpcResult = await queryRpcTx(dupTxHash, CONFIG.oracleAccountId);
    console.log("RPC Query Status Result:");
    console.log(JSON.stringify(rpcResult.result?.status, null, 2));
    console.log("\nReceipts Execution Outcomes & Logs:");
    const outcomes = rpcResult.result?.receipts_outcome?.map((ro) => ({
      receipt_id: ro.id,
      executor: ro.outcome?.executor_id,
      status: ro.outcome?.status,
      logs: ro.outcome?.logs,
    }));
    console.log(JSON.stringify(outcomes, null, 2));
  }

  console.log(`\n5. Control Test: Oracle settling invoice 2 with fresh receipt hash B: ${receiptB}...`);
  const controlTx = await oracleNear.call(
    CONFIG.settleContractId,
    "settle_invoice",
    {
      id: inv2,
      near_receipt_hash: receiptB,
      correlation_id: `corr_ctrl_${testSuffix}`,
      deposit_address: `0x_deposit_ctrl_${testSuffix}`,
      payer_chain_tx: `0x_tx_ctrl_${testSuffix}`,
      payer_chain: "Base",
    },
    { gas: "30 Tgas" }
  );
  const controlHash = controlTx.transaction?.hash || controlTx.transaction_outcome?.id;
  console.log(`Control test passed! Invoice 2 settled with receipt B! Tx Hash: ${controlHash}`);

  console.log(`\n6. Verifying on-chain state of Invoice 2...`);
  await new Promise((r) => setTimeout(r, 2000));
  const inv2State = await oracleNear.view(CONFIG.settleContractId, "get_invoice", { id: inv2 });
  console.log("Invoice 2 On-Chain State:");
  console.log(JSON.stringify(inv2State, null, 2));

  if (inv2State && inv2State.is_paid && inv2State.near_receipt_hash === receiptB) {
    console.log("\n=== ALL ASSERTIONS PASSED ===");
    console.log("1. Duplicate receipt was rejected on-chain.");
    console.log("2. Control invoice was settled with fresh receipt.");
    console.log("3. Contract state verified.");
  } else {
    console.error("FAILURE: Invoice 2 state was not updated correctly.");
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
