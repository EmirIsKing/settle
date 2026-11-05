import { Near } from "near-kit";
import { CONFIG } from "../src/lib/config.js";

async function main() {
  console.log("Connecting to NEAR Testnet via near-kit...");
  console.log(`Contract  : ${CONFIG.settleContractId}`);
  console.log(`Relayer   : ${CONFIG.relayerAccountId}`);
  console.log(`Oracle    : ${CONFIG.oracleAccountId}`);
  console.log(`Freelancer: ${CONFIG.freelancerAccountId}\n`);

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

  const invoiceId = `inv_real_${Date.now()}`;
  console.log(`[Step 1: REAL NEP-366 DELEGATE ACTION] Freelancer signs record_invoice for ${invoiceId}`);

  // Build and sign off-chain delegate action (freelancer pays 0 gas)
  const { payload, signedDelegateAction } = await freelancerNear
    .transaction(CONFIG.freelancerAccountId)
    .functionCall(
      CONFIG.settleContractId,
      "record_invoice",
      {
        id: invoiceId,
        freelancer_id: CONFIG.freelancerAccountId,
        amount_usd_cents: 15000, // $150.00
        description: "Testnet Real Invoicing Run",
      },
      { gas: "30 Tgas" }
    )
    .delegate({
      blockHeightOffset: 120,
    });

  console.log("Delegate action signed off-chain by freelancer.");
  console.log("[Step 2: REAL RELAYER EXECUTION] Relayer submits signedDelegateAction to testnet...");

  const relayerReceipt = await relayerNear
    .transaction(CONFIG.relayerAccountId)
    .signedDelegateAction(signedDelegateAction)
    .send();

  const relayerTxHash = relayerReceipt.transaction?.hash || relayerReceipt.transaction_outcome?.id;
  console.log(`Relayed successfully!`);
  console.log(`Tx Hash : ${relayerTxHash}`);
  console.log(`Explorer: https://testnet.nearblocks.io/txns/${relayerTxHash}\n`);

  // Verify on-chain view method
  const onChainBefore = await relayerNear.view(CONFIG.settleContractId, "get_invoice", { id: invoiceId });
  console.log("On-chain record before payment:", onChainBefore);

  console.log("\n[Step 3: REAL ORACLE SETTLEMENT] Oracle attests payment on-chain...");
  const dummyReceiptHash = relayerTxHash; // use the real receipt hash from step 2 as verified receipt
  const correlationId = `corr_1click_${Date.now()}`;
  const depositAddress = `0x_mock_deposit_base_${Date.now().toString(16)}`;
  const payerChainTx = `0x_base_tx_${Date.now().toString(16)}`;

  const oracleReceipt = await oracleNear.call(
    CONFIG.settleContractId,
    "settle_invoice",
    {
      id: invoiceId,
      near_receipt_hash: dummyReceiptHash,
      correlation_id: correlationId,
      deposit_address: depositAddress,
      payer_chain_tx: payerChainTx,
      payer_chain: "Base",
    },
    { gas: "30 Tgas" }
  );

  const oracleTxHash = oracleReceipt.transaction?.hash || oracleReceipt.transaction_outcome?.id;
  console.log(`Settled on-chain by Oracle!`);
  console.log(`Tx Hash : ${oracleTxHash}`);
  console.log(`Explorer: https://testnet.nearblocks.io/txns/${oracleTxHash}\n`);

  // Verify on-chain view method after settlement
  const onChainAfter = await relayerNear.view(CONFIG.settleContractId, "get_invoice", { id: invoiceId });
  console.log("On-chain record after payment:", onChainAfter);
}

main().catch(console.error);

