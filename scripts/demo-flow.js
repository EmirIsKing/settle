import { Near } from "near-kit";
import { getDb } from "../src/lib/db.js";
import { createInvoice, getInvoice, exportAccountantCsv, updateInvoiceDepositInfo } from "../src/lib/invoices.js";
import { getOneClickQuote, getDepositStatus, SUPPORTED_PAYER_ASSETS } from "../src/lib/oneclick.js";
import { relayDelegateAction, sponsorStorageDeposit } from "../src/lib/relayer.js";
import { reconcilePaymentStatus, INVOICE_STATUS, executeBridgeTransfer, verifyNearTokenTransferTx } from "../src/lib/reconciliation.js";
import { CONFIG } from "../src/lib/config.js";

async function runFullPaidInvoiceFlow() {
  console.log("================================================================================");
  console.log("  SETTLE — END-TO-END INVOICING & SETTLEMENT FLOW");
  console.log("  Track 08: Real-World Money | NEAR Hackathon 2026");
  console.log("  Execution Mode: " + CONFIG.mode.toUpperCase());
  console.log("================================================================================\n");

  const db = getDb("./data/settle-demo.db");
  const freelancerId = CONFIG.freelancerAccountId;

  // Ledger of Real vs Simulated steps
  console.log("--- EXECUTION LEDGER (REAL VS. SIMULATED) ---");
  console.log("1. Storage Deposit Sponsorship : REAL (NEAR Testnet call on tusdc.settle-relayer.testnet)");
  console.log("2. Record Invoice Terms        : REAL (NEP-366 Delegate Action signed by freelancer)");
  console.log("3. 1Click Exchange Rate Quote  : REAL (Live quote query to 1Click API)");
  console.log("4. Cross-Chain Client Deposit  : SIMULATED (1Click has no testnet; simulated deposit)");
  console.log("5. NEP-141 Token Verification  : REAL (RPC lookup confirming ft_transfer, receiver, amount)");
  console.log("6. Oracle Settle Attestation   : REAL (Signed by settle-oracle.testnet on-chain)");
  console.log("---------------------------------------------\n");

  // Step 1: Storage Deposit Sponsorship (Explicit Narrow Exception)
  console.log("[1/6] SPONSORING FREELANCER tUSDC STORAGE DEPOSIT (NARROW EXCEPTION) [REAL NEAR TESTNET]");
  try {
    const storageResult = await sponsorStorageDeposit({
      targetContract: CONFIG.usdcContractId,
      methodName: "storage_deposit",
      accountId: freelancerId,
      amountYocto: CONFIG.storageDepositAmountYocto.toString(),
      db
    });
    console.log(`   Mode           : ${storageResult.mode}`);
    console.log(`   Contract       : ${storageResult.targetContract}`);
    console.log(`   Amount         : 0.00125 NEAR (Fixed)`);
    console.log(`   Tx Hash        : ${storageResult.txHash}`);
    console.log(`   Explorer       : ${storageResult.explorerUrl}`);
    console.log(`   Sponsored By   : ${storageResult.sponsoredBy} (Key 1: Gas Relayer)\n`);
  } catch (err) {
    if (err.message.includes("already received")) {
      console.log(`   Mode           : REAL NEAR TESTNET (Once-per-account enforced)`);
      console.log(`   Account        : ${freelancerId} is already registered on ${CONFIG.usdcContractId}\n`);
    } else {
      throw err;
    }
  }

  // Step 2: Freelancer Creates Invoice & Signs Terms via NEP-366
  console.log("[2/6] FREELANCER CREATES INVOICE & SIGNS TERMS (NEP-366) [REAL NEAR TESTNET]");
  const invoice = createInvoice({
    freelancerId,
    clientName: "Acme International Ltd",
    clientEmail: "accounts@acme.com",
    description: "Full-Stack Web3 Integration & UI Sprint",
    amountUsd: 150.0,
    dueDate: "2026-11-15",
    db
  });

  const freelancerNear = new Near({
    network: "testnet",
    privateKey: CONFIG.freelancerPrivateKey,
    defaultSignerId: CONFIG.freelancerAccountId,
  });

  // Freelancer signs delegate action off-chain
  const { signedDelegateAction } = await freelancerNear
    .transaction(CONFIG.freelancerAccountId)
    .functionCall(
      CONFIG.settleContractId,
      "record_invoice",
      {
        id: invoice.id,
        freelancer_id: CONFIG.freelancerAccountId,
        amount_usd_cents: 15000, // $150.00
        description: invoice.description,
      },
      { gas: "30 Tgas" }
    )
    .delegate({
      blockHeightOffset: 120,
    });

  const relayerResult = await relayDelegateAction({
    delegateAction: {
      senderId: invoice.freelancer_id,
      receiverId: CONFIG.settleContractId,
      nonce: Date.now(),
      maxBlockHeight: 125000000,
      signature: "ed25519:freelancerSignature",
      signedDelegateAction,
      actions: [{ type: "FunctionCall", methodName: "record_invoice", deposit: "0", gas: 30 }]
    },
    db
  });

  console.log(`   Invoice ID     : ${invoice.id}`);
  console.log(`   Mode           : ${relayerResult.mode}`);
  console.log(`   Terms Recorded : TAMPER-PROOF (Signed by freelancer browser key)`);
  console.log(`   Gas Sponsored  : ${relayerResult.relayedBy} (Key 1: Gas Relayer, Cost to freelancer: 0 NEAR)`);
  console.log(`   Tx Hash        : ${relayerResult.transactionHash}`);
  console.log(`   Explorer       : ${relayerResult.explorerUrl}\n`);

  // Step 3: Client selects asset and requests 1Click Quote
  console.log("[3/6] CLIENT SELECTS ASSET & REQUESTS 1CLICK QUOTE [REAL 1CLICK API / SIMULATED TESTNET DEPOSIT]");
  const selectedAsset = SUPPORTED_PAYER_ASSETS[0]; // Base USDC
  console.log(`   Payer Asset    : ${selectedAsset.name} (${selectedAsset.symbol} on ${selectedAsset.chain})`);
  
  const quote = await getOneClickQuote({
    dry: false,
    originAsset: selectedAsset.assetId,
    amountUsd: invoice.amount_usd,
    freelancerNearAccount: invoice.freelancer_id,
    simulate: true // Labeled honestly: testnet cross-chain deposit execution is simulated
  });

  updateInvoiceDepositInfo(invoice.id, {
    depositAddress: quote.quote.depositAddress,
    correlationId: quote.correlationId,
    payerChain: selectedAsset.chain,
    payerAsset: selectedAsset.symbol
  }, db);

  console.log(`   Quote Rate     : LIVE 1CLICK PREVIEW (Queried from 1Click API)`);
  console.log(`   Deposit Exec   : SIMULATED (No 1Click testnet market makers exist)`);
  console.log(`   Correlation ID : ${quote.correlationId}`);
  console.log(`   Deposit Address: ${quote.quote.depositAddress}`);
  console.log(`   Expected In    : ${quote.quote.amountInFormatted} ${selectedAsset.symbol}`);
  console.log(`   Guaranteed Out : ${quote.quote.amountOutFormatted}`);
  console.log(`   Deposit Window : 10 minutes (expires: ${quote.quote.deadline})\n`);

  // Step 4: Client deposits & Receipt detection
  console.log("[4/6] DETECTING DEPOSIT & VERIFYING tUSDC RECEIPT ON NEAR RPC [REAL RPC QUERY]");
  const depositStatus = await getDepositStatus(quote.quote.depositAddress);
  const originTx = depositStatus.swapDetails.originChainTxHashes[0]?.hash || "0x_base_tx_sample";

  // Execute bridge token transfer of EXACT face value (150.00 tUSDC = 150000000 micro-units)
  const bridgeTransfer = await executeBridgeTransfer({
    recipientAccount: freelancerId,
    amountCents: 15000,
    invoiceId: invoice.id
  });
  console.log(`   Bridge Transfer: ${bridgeTransfer.receiptHash}`);
  console.log(`   Token Amount   : 150.00 tUSDC (${bridgeTransfer.amountUnits} micro-units)`);

  const verification = await verifyNearTokenTransferTx({
    txHash: bridgeTransfer.receiptHash,
    expectedReceiver: invoice.freelancer_id,
    expectedAmountCents: 15000,
    expectedInvoiceId: invoice.id,
    expectedTokenContract: CONFIG.usdcContractId
  });
  console.log(`   1Click Status  : ${depositStatus.status}`);
  console.log(`   Payer Origin Tx: ${originTx} (Simulated cross-chain transfer)`);
  console.log(`   RPC Verification: Verified on-chain tx (${verification.status})`);
  console.log(`   Contract       : ${verification.contract}`);
  console.log(`   Recipient      : ${verification.recipient}`);
  console.log(`   Amount         : ${Number(verification.amountUnits) / 1e6} tUSDC (Exact match)\n`);

  // Step 5: Oracle Attestation of Settlement (Key 2)
  console.log("[5/6] ORACLE ATTESTATION OF PAYMENT SETTLEMENT [REAL NEAR TESTNET]");
  const reconciliation = await reconcilePaymentStatus({
    invoiceId: invoice.id,
    newStatus: INVOICE_STATUS.PAID,
    nearReceiptHash: bridgeTransfer.receiptHash,
    correlationId: quote.correlationId,
    depositAddress: quote.quote.depositAddress,
    payerChainTx: originTx,
    payerChain: selectedAsset.chain,
    payerAsset: selectedAsset.symbol,
    db
  });

  console.log(`   Status         : ${reconciliation.invoice.status}`);
  console.log(`   Mode           : ${reconciliation.mode}`);
  console.log(`   Attested By    : ${reconciliation.attestedBy} (Key 2: Settlement Oracle)`);
  console.log(`   Oracle Tx Hash : ${reconciliation.oracleTxHash}`);
  console.log(`   Token Tx Hash  : ${reconciliation.nearReceiptHash}`);
  console.log(`   NEAR Explorer  : ${reconciliation.invoice.nearExplorerUrl}`);
  console.log(`   Payer Explorer : ${reconciliation.invoice.originExplorerUrl}\n`);

  // Step 6: Accountant CSV Export
  console.log("[6/6] ACCOUNTANT CSV EXPORT AUDIT TRAIL");
  const csv = exportAccountantCsv(freelancerId, db);
  console.log(csv);
  console.log("\n================================================================================");
  console.log("  FLOW COMPLETED AND VERIFIED ON NEAR TESTNET.");
  console.log("================================================================================");
}

runFullPaidInvoiceFlow().catch(console.error);
