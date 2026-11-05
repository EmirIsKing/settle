import { Near } from "near-kit";
import { getDb } from "../src/lib/db.js";
import { createInvoice, getInvoice, updateInvoiceDepositInfo } from "../src/lib/invoices.js";
import { relayDelegateAction } from "../src/lib/relayer.js";
import { executeBridgeTransfer, reconcilePaymentStatus, INVOICE_STATUS } from "../src/lib/reconciliation.js";
import { CONFIG } from "../src/lib/config.js";

async function seedDemoInvoices() {
  console.log("================================================================================");
  console.log("  SETTLE — SEED REALISTIC DEMO INVOICES");
  console.log("  Mode: " + CONFIG.mode.toUpperCase());
  console.log("================================================================================\n");

  const db = getDb();
  const freelancerId = CONFIG.freelancerAccountId;
  const freelancerName = "Alex Chen Design Studio (Demo Payee)";

  const dayMs = 86400000;
  const datePast10 = new Date(Date.now() - 10 * dayMs).toISOString().split("T")[0];
  const datePast5 = new Date(Date.now() - 5 * dayMs).toISOString().split("T")[0];
  const dateFuture14 = new Date(Date.now() + 14 * dayMs).toISOString().split("T")[0];
  const dateTomorrow = new Date(Date.now() + 1 * dayMs).toISOString().split("T")[0];

  const isTestnet = CONFIG.mode === "testnet" && CONFIG.freelancerPrivateKey && CONFIG.oraclePrivateKey;

  let freelancerNear = null;
  if (isTestnet) {
    freelancerNear = new Near({
      network: "testnet",
      privateKey: CONFIG.freelancerPrivateKey,
      defaultSignerId: freelancerId,
    });
  }

  async function recordOnChainIfTestnet(invoice) {
    if (!isTestnet || !freelancerNear) {
      return `sim_tx_record_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    }
    try {
      const { signedDelegateAction } = await freelancerNear
        .transaction(freelancerId)
        .functionCall(
          CONFIG.settleContractId,
          "record_invoice",
          {
            id: invoice.id,
            freelancer_id: freelancerId,
            amount_usd_cents: Math.round(invoice.amount_usd * 100),
            description: invoice.description,
          },
          { gas: "30 Tgas" }
        )
        .delegate({ blockHeightOffset: 120 });

      const relayRes = await relayDelegateAction({
        delegateAction: {
          senderId: freelancerId,
          receiverId: CONFIG.settleContractId,
          nonce: Date.now() + Math.floor(Math.random() * 1000),
          maxBlockHeight: 125000000,
          signature: "ed25519:freelancerSignature",
          signedDelegateAction,
          actions: [{ type: "FunctionCall", methodName: "record_invoice", deposit: "0", gas: 30 }]
        },
        db
      });
      return relayRes.transactionHash;
    } catch (err) {
      console.warn(`   [Notice: On-Chain Record] ${err.message}`);
      return `sim_tx_record_${Date.now()}`;
    }
  }

  // -------------------------------------------------------------------------
  // Invoice 1: PAID ($125.00) — Full-Stack Web3 Application & UI Integration
  // -------------------------------------------------------------------------
  const id1 = `inv_demo_paid_1_${Date.now().toString(36)}`;
  console.log(`[1/4] Seeding PAID Invoice 1: ${id1}...`);
  const inv1 = createInvoice({
    id: id1,
    freelancerId,
    freelancerName,
    clientName: "Acme International Ltd",
    clientEmail: "billing@acme.com",
    description: "Full-Stack Web3 Application & UI Integration",
    amountUsd: 125.00,
    dueDate: datePast10,
    db
  });

  const tx1 = await recordOnChainIfTestnet(inv1);
  if (tx1) {
    db.prepare("UPDATE invoices SET near_tx_hash = ? WHERE id = ?").run(tx1, id1);
  }

  let settle1Res;
  if (isTestnet) {
    console.log("   Executing bridge tUSDC transfer & on-chain oracle settlement...");
    settle1Res = await reconcilePaymentStatus({
      invoiceId: id1,
      newStatus: INVOICE_STATUS.PAID,
      nearReceiptHash: null, // triggers real executeBridgeTransfer + RPC verify + oracle settle
      correlationId: `corr_demo1_${Date.now()}`,
      depositAddress: `0x_simulated_deposit_base_${Date.now().toString(16)}`,
      payerChainTx: `0x_simulated_base_tx_${Date.now().toString(16)}`,
      payerChain: "Base",
      payerAsset: "USDC",
      db
    });
  } else {
    settle1Res = await reconcilePaymentStatus({
      invoiceId: id1,
      newStatus: INVOICE_STATUS.PAID,
      nearReceiptHash: `sim_rcpt_${Date.now()}`,
      correlationId: `corr_simulated_demo1_${Date.now()}`,
      depositAddress: `0x_simulated_deposit_base_${Date.now().toString(16)}`,
      payerChainTx: `0x_simulated_base_tx_${Date.now().toString(16)}`,
      payerChain: "Base",
      payerAsset: "USDC",
      db
    });
  }
  console.log(`   Status: PAID | Receipt: ${settle1Res.nearReceiptHash} | Oracle Tx: ${settle1Res.oracleTxHash}\n`);

  // -------------------------------------------------------------------------
  // Invoice 2: PAID ($250.00) — Smart Contract Security Audit & Review
  // -------------------------------------------------------------------------
  const id2 = `inv_demo_paid_2_${Date.now().toString(36)}`;
  console.log(`[2/4] Seeding PAID Invoice 2: ${id2}...`);
  const inv2 = createInvoice({
    id: id2,
    freelancerId,
    freelancerName,
    clientName: "ConsenSys Horizon Labs",
    clientEmail: "finance@consensys-horizon.io",
    description: "Smart Contract Security Audit & Access Control Review",
    amountUsd: 250.00,
    dueDate: datePast5,
    db
  });

  const tx2 = await recordOnChainIfTestnet(inv2);
  if (tx2) {
    db.prepare("UPDATE invoices SET near_tx_hash = ? WHERE id = ?").run(tx2, id2);
  }

  let settle2Res;
  if (isTestnet) {
    console.log("   Executing bridge tUSDC transfer & on-chain oracle settlement...");
    settle2Res = await reconcilePaymentStatus({
      invoiceId: id2,
      newStatus: INVOICE_STATUS.PAID,
      nearReceiptHash: null,
      correlationId: `corr_demo2_${Date.now()}`,
      depositAddress: `0x_simulated_deposit_arb_${Date.now().toString(16)}`,
      payerChainTx: `0x_simulated_arb_tx_${Date.now().toString(16)}`,
      payerChain: "Arbitrum",
      payerAsset: "USDC",
      db
    });
  } else {
    settle2Res = await reconcilePaymentStatus({
      invoiceId: id2,
      newStatus: INVOICE_STATUS.PAID,
      nearReceiptHash: `sim_rcpt_2_${Date.now()}`,
      correlationId: `corr_simulated_demo2_${Date.now()}`,
      depositAddress: `0x_simulated_deposit_arb_${Date.now().toString(16)}`,
      payerChainTx: `0x_simulated_arb_tx_${Date.now().toString(16)}`,
      payerChain: "Arbitrum",
      payerAsset: "USDC",
      db
    });
  }
  console.log(`   Status: PAID | Receipt: ${settle2Res.nearReceiptHash} | Oracle Tx: ${settle2Res.oracleTxHash}\n`);

  // -------------------------------------------------------------------------
  // Invoice 3: PENDING ($180.00) — Design System & React Component Library
  // -------------------------------------------------------------------------
  const id3 = `inv_demo_pending_1_${Date.now().toString(36)}`;
  console.log(`[3/4] Seeding PENDING Invoice 3: ${id3}...`);
  const inv3 = createInvoice({
    id: id3,
    freelancerId,
    freelancerName,
    clientName: "Vercel Hypermedia Inc",
    clientEmail: "accounts@hypermedia.dev",
    description: "Design System Architecture & React Component Library",
    amountUsd: 180.00,
    dueDate: dateFuture14,
    db
  });

  const tx3 = await recordOnChainIfTestnet(inv3);
  if (tx3) {
    db.prepare("UPDATE invoices SET near_tx_hash = ? WHERE id = ?").run(tx3, id3);
  }
  console.log(`   Status: PENDING | Due: ${dateFuture14} | Awaiting Client Payment\n`);

  // -------------------------------------------------------------------------
  // Invoice 4: DUE SOON ($95.00) — REST API Backend & Webhook Engine
  // -------------------------------------------------------------------------
  const id4 = `inv_demo_duesoon_${Date.now().toString(36)}`;
  console.log(`[4/4] Seeding DUE SOON Invoice 4: ${id4}...`);
  const inv4 = createInvoice({
    id: id4,
    freelancerId,
    freelancerName,
    clientName: "Stripe Global Payments UK",
    clientEmail: "invoicing@stripe-uk.com",
    description: "REST API Backend & Webhook Reconciliation Engine",
    amountUsd: 95.00,
    dueDate: dateTomorrow, // Relative: tomorrow!
    db
  });

  const tx4 = await recordOnChainIfTestnet(inv4);
  if (tx4) {
    db.prepare("UPDATE invoices SET near_tx_hash = ? WHERE id = ?").run(tx4, id4);
  }
  console.log(`   Status: PENDING (DUE SOON: ${dateTomorrow}) | Awaiting Client Payment\n`);

  console.log("================================================================================");
  console.log("  DEMO SEED COMPLETED SUCCESSFULLY!");
  console.log("  4 realistic invoices created across PAID, PENDING, and DUE SOON states.");
  console.log("================================================================================");
}

seedDemoInvoices().catch(err => {
  console.error("Seed error:", err);
  process.exit(1);
});

