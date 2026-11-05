import { Near } from "near-kit";
import { CONFIG } from "../src/lib/config.js";

async function main() {
  console.log("=== On-Chain Test: Duplicate Receipt Hash Rejection ===");
  console.log(`Contract : ${CONFIG.settleContractId}`);
  console.log(`Freelancer: ${CONFIG.freelancerAccountId}`);
  console.log(`Oracle   : ${CONFIG.oracleAccountId}`);

  const freelancerNear = new Near({
    network: "testnet",
    privateKey: CONFIG.freelancerPrivateKey,
    defaultSignerId: CONFIG.freelancerAccountId,
  });

  const relayerNear = new Near({
    network: "testnet",
    privateKey: CONFIG.relayerPrivateKey,
    defaultSignerId: CONFIG.relayerAccountId,
  });

  const oracleNear = new Near({
    network: "testnet",
    privateKey: CONFIG.oraclePrivateKey,
    defaultSignerId: CONFIG.oracleAccountId,
  });

  const testSuffix = Date.now().toString(16);
  const inv1 = `inv_test1_${testSuffix}`;
  const inv2 = `inv_test2_${testSuffix}`;
  const sharedReceiptHash = `receipt_test_${testSuffix}`;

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

  console.log(`\n3. Oracle settling invoice 1 with receipt hash: ${sharedReceiptHash}...`);
  const settle1Tx = await oracleNear.call(
    CONFIG.settleContractId,
    "settle_invoice",
    {
      id: inv1,
      near_receipt_hash: sharedReceiptHash,
      correlation_id: `corr_test1_${testSuffix}`,
      deposit_address: `0x_deposit1_${testSuffix}`,
      payer_chain_tx: `0x_tx1_${testSuffix}`,
      payer_chain: "Base",
    },
    { gas: "30 Tgas" }
  );
  console.log(`Invoice 1 settled successfully! Tx Hash: ${settle1Tx.transaction?.hash || settle1Tx.transaction_outcome?.id}`);

  console.log(`\n4. Oracle attempting to settle invoice 2 with the SAME receipt hash: ${sharedReceiptHash}...`);
  try {
    const settle2Tx = await oracleNear.call(
      CONFIG.settleContractId,
      "settle_invoice",
      {
        id: inv2,
        near_receipt_hash: sharedReceiptHash,
        correlation_id: `corr_test2_${testSuffix}`,
        deposit_address: `0x_deposit2_${testSuffix}`,
        payer_chain_tx: `0x_tx2_${testSuffix}`,
        payer_chain: "Base",
      },
      { gas: "30 Tgas" }
    );
    console.error("ERROR: Settle transaction 2 was expected to FAIL, but succeeded unexpectedly:", settle2Tx);
    process.exit(1);
  } catch (err) {
    console.log("\n[ON-CHAIN REJECTION VERIFIED]");
    console.log("Contract successfully rejected duplicate receipt reuse!");
    console.log("Error details:", err.message);
  }
}

main().catch(err => {
  console.error("Fatal test error:", err);
  process.exit(1);
});
