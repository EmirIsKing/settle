import crypto from "node:crypto";
import { getDb } from "./db.js";

export function createInvoice({
  id = null,
  freelancerId,
  clientName,
  clientEmail = "",
  description,
  amountUsd,
  dueDate,
  db = null
}) {
  if (!freelancerId) throw new Error("freelancerId is required");
  if (!clientName) throw new Error("clientName is required");
  if (!amountUsd || amountUsd <= 0) throw new Error("amountUsd must be positive");
  if (!dueDate) throw new Error("dueDate is required");

  const database = db || getDb();
  const invoiceId = id || `inv_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;
  const now = Date.now();

  const stmt = database.prepare(`
    INSERT INTO invoices (
      id, freelancer_id, client_name, client_email, description,
      amount_usd, due_date, status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?)
  `);

  stmt.run(
    invoiceId,
    freelancerId,
    clientName,
    clientEmail,
    description || "Professional Services",
    amountUsd,
    dueDate,
    now,
    now
  );

  return getInvoice(invoiceId, database);
}

export function getInvoice(id, db = null) {
  const database = db || getDb();
  const stmt = database.prepare("SELECT * FROM invoices WHERE id = ?");
  const row = stmt.get(id);
  if (!row) return null;
  return row;
}

export function listInvoices(freelancerId, db = null) {
  const database = db || getDb();
  const stmt = database.prepare("SELECT * FROM invoices WHERE freelancer_id = ? ORDER BY created_at DESC");
  return stmt.all(freelancerId);
}

export function updateInvoiceDepositInfo(id, { depositAddress, correlationId, payerChain, payerAsset }, db = null) {
  const database = db || getDb();
  const now = Date.now();
  const stmt = database.prepare(`
    UPDATE invoices
    SET deposit_address = ?, correlation_id = ?, payer_chain = ?, payer_asset = ?, updated_at = ?
    WHERE id = ?
  `);
  stmt.run(depositAddress, correlationId, payerChain, payerAsset, now, id);
  return getInvoice(id, database);
}

export function exportAccountantCsv(freelancerId, db = null) {
  const invoices = listInvoices(freelancerId, db);
  const disclaimer = "# Settle Audit Ledger: deposit_address and payer_chain_tx represent simulated cross-chain leg in testnet mode. NEAR Tx Hash and Receipt Hash are real NEAR testnet transactions.\n";
  const headers = [
    "Invoice ID",
    "Date Created",
    "Due Date",
    "Client Name",
    "Description",
    "Amount (USD)",
    "Status",
    "Settlement Asset",
    "Payer Chain",
    "NEAR Tx Hash",
    "Settled Date",
    "Cross-chain leg",
    "NEAR Settlement leg"
  ];

  const escapeCsv = (val) => {
    if (val === null || val === undefined) return "";
    const str = String(val);
    if (str.includes(",") || str.includes("\"") || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = invoices.map(inv => [
    inv.id,
    new Date(inv.created_at).toISOString().split("T")[0],
    inv.due_date,
    inv.client_name,
    inv.description,
    inv.amount_usd.toFixed(2),
    inv.status,
    "tUSDC (NEAR)",
    inv.payer_chain || "N/A",
    inv.near_tx_hash || "N/A",
    inv.settled_at ? new Date(inv.settled_at).toISOString().split("T")[0] : "N/A",
    "SIMULATED (No 1Click testnet)",
    "REAL (NEAR Testnet)"
  ]);

  return disclaimer + [headers.join(","), ...rows.map(r => r.map(escapeCsv).join(","))].join("\n");
}
