import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { CONFIG } from "./config.js";

let dbInstance = null;

export function getDb(customPath = null) {
  if (dbInstance && !customPath) {
    return dbInstance;
  }

  const dbPath = customPath || CONFIG.databasePath;
  
  if (dbPath !== ":memory:") {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new DatabaseSync(dbPath);

  // Initialize schema
  db.exec(`
    CREATE TABLE IF NOT EXISTS invoices (
      id TEXT PRIMARY KEY,
      freelancer_id TEXT NOT NULL,
      freelancer_name TEXT,
      client_name TEXT NOT NULL,
      client_email TEXT,
      description TEXT NOT NULL,
      amount_usd REAL NOT NULL,
      due_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      settled_at INTEGER,
      near_tx_hash TEXT,
      near_receipt_hash TEXT UNIQUE,
      payer_chain TEXT,
      payer_asset TEXT,
      deposit_address TEXT,
      correlation_id TEXT
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_invoices_receipt_hash
    ON invoices(near_receipt_hash)
    WHERE near_receipt_hash IS NOT NULL;

    CREATE TABLE IF NOT EXISTS relayer_nonces (
      account_id TEXT NOT NULL,
      nonce INTEGER NOT NULL,
      used_at INTEGER NOT NULL,
      PRIMARY KEY (account_id, nonce)
    );

    CREATE TABLE IF NOT EXISTS relayer_daily_usage (
      usage_date TEXT PRIMARY KEY,
      gas_spent_tgas REAL NOT NULL DEFAULT 0,
      tx_count INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS relayer_rate_limits (
      client_key TEXT PRIMARY KEY,
      window_start INTEGER NOT NULL,
      request_count INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS payment_events (
      id TEXT PRIMARY KEY,
      invoice_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (invoice_id) REFERENCES invoices(id)
    );

    CREATE TABLE IF NOT EXISTS relayer_storage_sponsorships (
      account_id TEXT PRIMARY KEY,
      sponsored_at INTEGER NOT NULL,
      amount_yocto TEXT NOT NULL
    );
  `);

  try {
    db.exec(`ALTER TABLE invoices ADD COLUMN near_receipt_hash TEXT;`);
  } catch {
    // Column already exists
  }
  try {
    db.exec(`ALTER TABLE invoices ADD COLUMN freelancer_name TEXT;`);
  } catch {
    // Column already exists
  }
  try {
    db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_invoices_receipt_hash ON invoices(near_receipt_hash) WHERE near_receipt_hash IS NOT NULL;`);
  } catch {
    // Index already exists
  }

  if (!customPath) {
    dbInstance = db;
  }
  return db;
}

