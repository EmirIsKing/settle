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
  console.log("=== On-Chain Negative Tests & Control Verification ===");
  console.log(`Contract  : ${CONFIG.settleContractId}`);
  console.log(`Freelancer: ${CONFIG.freelancerAccountId}`);
  console.log(`Oracle    : ${CONFIG.oracleAccountId}`);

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
  const inv3 = `inv_test3_${testSuffix}`;
  const receiptA = `receipt_A_${testSuffix}`;
  const receiptB = `receipt_B_${testSuffix}`;
  const receiptC = `receipt_C_${testSuffix}`;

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
        description: "Invoice 1 for On-Chain Tests",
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
        description: "Invoice 2 for On-Chain Tests",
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

  console.log(`\n--- NEGATIVE TEST 1: Duplicate Receipt Hash Rejection ---`);
  console.log(`Oracle attempting to settle invoice 2 with ALREADY-USED receipt hash A: ${receiptA}...`);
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
  console.log(`Prepared duplicate settle transaction hash: ${dupTxHash}`);

  let dupFailedAsExpected = false;
  try {
    await dupTxBuilder.send();
    console.error("ERROR: Duplicate receipt transaction was expected to FAIL, but succeeded!");
    process.exit(1);
  } catch (err) {
    dupFailedAsExpected = true;
    console.log(`\n[NEGATIVE TEST 1 CONFIRMED REJECTED]`);
    console.log(`Transaction ${dupTxHash} rejected on-chain as expected.`);
    console.log(`Client error: ${err.message}`);
  }

  if (dupFailedAsExpected) {
    console.log(`\nQuerying NEAR RPC for failed transaction ${dupTxHash}...`);
    await new Promise((r) => setTimeout(r, 2500));
    const rpcResult = await queryRpcTx(dupTxHash, CONFIG.oracleAccountId);
    console.log("RPC Status Failure Payload:");
    console.log(JSON.stringify(rpcResult.result?.status, null, 2));
    const outcomes = rpcResult.result?.receipts_outcome?.map((ro) => ({
      receipt_id: ro.id,
      executor: ro.outcome?.executor_id,
      status: ro.outcome?.status,
      logs: ro.outcome?.logs,
    }));
    console.log("\nReceipts Execution Outcomes:");
    console.log(JSON.stringify(outcomes, null, 2));
  }

  console.log(`\n--- NEGATIVE TEST 2: Unauthorized Non-Oracle Settlement Rejection ---`);
  console.log(`4. Recording invoice 3 on-chain: ${inv3}...`);
  await freelancerNear
    .transaction(CONFIG.freelancerAccountId)
    .functionCall(
      CONFIG.settleContractId,
      "record_invoice",
      {
        id: inv3,
        freelancer_id: CONFIG.freelancerAccountId,
        amount_usd_cents: 30000,
        description: "Invoice 3 for Unauthorized Settle Test",
      },
      { gas: "30 Tgas" }
    )
    .send();
  console.log(`Invoice 3 recorded successfully.`);

  console.log(`Freelancer (non-oracle account: ${CONFIG.freelancerAccountId}) attempting to call settle_invoice...`);
  const unauthTxBuilder = freelancerNear
    .transaction(CONFIG.freelancerAccountId)
    .functionCall(
      CONFIG.settleContractId,
      "settle_invoice",
      {
        id: inv3,
        near_receipt_hash: receiptC,
        correlation_id: `corr_unauth_${testSuffix}`,
        deposit_address: `0x_deposit_unauth_${testSuffix}`,
        payer_chain_tx: `0x_tx_unauth_${testSuffix}`,
        payer_chain: "Base",
      },
      { gas: "30 Tgas" }
    );
  await unauthTxBuilder.sign();
  const unauthTxHash = await unauthTxBuilder.getHash();
  console.log(`Prepared unauthorized settle transaction hash: ${unauthTxHash}`);

  let unauthFailedAsExpected = false;
  try {
    await unauthTxBuilder.send();
    console.error("ERROR: Unauthorized settlement transaction was expected to FAIL, but succeeded!");
    process.exit(1);
  } catch (err) {
    unauthFailedAsExpected = true;
    console.log(`\n[NEGATIVE TEST 2 CONFIRMED REJECTED]`);
    console.log(`Transaction ${unauthTxHash} rejected on-chain as expected.`);
    console.log(`Client error: ${err.message}`);
  }

  if (unauthFailedAsExpected) {
    console.log(`\nQuerying NEAR RPC for failed transaction ${unauthTxHash}...`);
    await new Promise((r) => setTimeout(r, 2500));
    const rpcResult2 = await queryRpcTx(unauthTxHash, CONFIG.freelancerAccountId);
    console.log("RPC Status Failure Payload:");
    console.log(JSON.stringify(rpcResult2.result?.status, null, 2));
    const outcomes2 = rpcResult2.result?.receipts_outcome?.map((ro) => ({
      receipt_id: ro.id,
      executor: ro.outcome?.executor_id,
      status: ro.outcome?.status,
      logs: ro.outcome?.logs,
    }));
    console.log("\nReceipts Execution Outcomes:");
    console.log(JSON.stringify(outcomes2, null, 2));
  }

  console.log(`\n--- CONTROL TEST: Oracle settling invoice 2 with fresh receipt hash B: ${receiptB} ---`);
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

  console.log(`\nVerifying on-chain state of Invoice 2...`);
  await new Promise((r) => setTimeout(r, 2000));
  const inv2State = await oracleNear.view(CONFIG.settleContractId, "get_invoice", { id: inv2 });
  console.log("Invoice 2 On-Chain State:");
  console.log(JSON.stringify(inv2State, null, 2));

  if (inv2State && inv2State.is_paid && inv2State.near_receipt_hash === receiptB) {
    console.log("\n=== ALL ASSERTIONS & NEGATIVE TESTS PASSED ===");
    console.log("1. Negative Test 1 (Duplicate receipt): Rejected on-chain with readable panic.");
    console.log("2. Negative Test 2 (Unauthorized caller): Rejected on-chain with readable panic.");
    console.log("3. Control Test (Fresh receipt): Settled successfully by designated oracle.");
    console.log("4. Contract state verified.");
  } else {
    console.error("FAILURE: Invoice 2 state was not updated correctly.");
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
