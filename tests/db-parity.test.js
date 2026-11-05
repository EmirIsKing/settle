import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { JsDatabase, NativeDatabaseSync } from "../src/lib/db.js";

function setupNativeDb() {
  if (!NativeDatabaseSync) return null;
  const db = new NativeDatabaseSync(":memory:");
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
      near_tx_hash TEXT,
      near_receipt_hash TEXT,
      payer_chain TEXT,
      payer_asset TEXT,
      deposit_address TEXT,
      correlation_id TEXT,
      settled_at INTEGER
    );
    CREATE UNIQUE INDEX IF NOT EXISTS idx_invoices_receipt_hash ON invoices(near_receipt_hash) WHERE near_receipt_hash IS NOT NULL;

    CREATE TABLE IF NOT EXISTS relayer_nonces (
      account_id TEXT NOT NULL,
      nonce INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (account_id, nonce)
    );

    CREATE TABLE IF NOT EXISTS relayer_daily_usage (
      day TEXT PRIMARY KEY,
      total_gas_tgas REAL NOT NULL DEFAULT 0,
      request_count INTEGER NOT NULL DEFAULT 0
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
  return db;
}

function runDatabaseAssertions(db, engineName) {
  // 1. Invoice insertion & retrieval
  const invInsert = db.prepare(`
    INSERT INTO invoices (
      id, freelancer_id, freelancer_name, client_name, client_email,
      description, amount_usd, due_date, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  invInsert.run(
    "inv_parity_1",
    "alice.testnet",
    "Alex Chen Design Studio",
    "Acme Corp",
    "billing@acme.com",
    "UI/UX Design Deliverables",
    150.0,
    "2026-11-20",
    1700000000000,
    1700000000000
  );

  const fetched = db.prepare("SELECT * FROM invoices WHERE id = ?").get("inv_parity_1");
  assert.ok(fetched, `${engineName}: invoice should be found`);
  assert.equal(fetched.id, "inv_parity_1");
  assert.equal(fetched.freelancer_id, "alice.testnet");
  assert.equal(fetched.freelancer_name, "Alex Chen Design Studio");
  assert.equal(fetched.amount_usd, 150.0);
  assert.equal(fetched.status, "PENDING");

  // 2. Enforce UNIQUE constraint on invoices.id
  assert.throws(
    () => {
      invInsert.run(
        "inv_parity_1",
        "bob.testnet",
        "Bob Studios",
        "Beta LLC",
        "",
        "Dev",
        200.0,
        "2026-11-25",
        1700000001000,
        1700000001000
      );
    },
    /UNIQUE constraint failed/i,
    `${engineName}: duplicate invoice ID should throw UNIQUE constraint error`
  );

  // 3. Enforce UNIQUE constraint on near_receipt_hash
  const inv2Insert = db.prepare(`
    INSERT INTO invoices (
      id, freelancer_id, freelancer_name, client_name, client_email,
      description, amount_usd, due_date, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  inv2Insert.run(
    "inv_parity_2",
    "alice.testnet",
    "Alex Chen Design Studio",
    "Beta Ltd",
    "beta@corp.com",
    "Consulting",
    250.0,
    "2026-11-22",
    1700000002000,
    1700000002000
  );

  // Settle invoice 1 with receipt hash "rcpt_unique_abc"
  const settleUpdate = db.prepare(`
    UPDATE invoices
    SET status = ?, near_tx_hash = ?, near_receipt_hash = ?, payer_chain = ?, payer_asset = ?,
        deposit_address = ?, correlation_id = ?, settled_at = ?, updated_at = ?
    WHERE id = ?
  `);
  settleUpdate.run(
    "PAID",
    "tx_settle_1",
    "rcpt_unique_abc",
    "Base",
    "USDC",
    "0x_deposit_1",
    "corr_1",
    1700000003000,
    1700000003000,
    "inv_parity_1"
  );

  // Attempting to settle invoice 2 with the same receipt hash must fail
  assert.throws(
    () => {
      settleUpdate.run(
        "PAID",
        "tx_settle_2",
        "rcpt_unique_abc", // duplicate receipt!
        "Base",
        "USDC",
        "0x_deposit_2",
        "corr_2",
        1700000004000,
        1700000004000,
        "inv_parity_2"
      );
    },
    /UNIQUE constraint failed/i,
    `${engineName}: duplicate receipt hash must throw UNIQUE constraint error`
  );

  // 4. Relayer nonces: unique (account_id, nonce)
  const nonceInsert = db.prepare("INSERT INTO relayer_nonces (account_id, nonce, created_at) VALUES (?, ?, ?)");
  nonceInsert.run("relayer.testnet", 101, 1700000000000);
  assert.throws(
    () => {
      nonceInsert.run("relayer.testnet", 101, 1700000001000);
    },
    /UNIQUE constraint failed/i,
    `${engineName}: duplicate nonce must throw UNIQUE constraint error`
  );

  // 5. Relayer storage sponsorship: unique account_id (once per account)
  const sponInsert = db.prepare("INSERT INTO relayer_storage_sponsorships (account_id, sponsored_at, amount_yocto) VALUES (?, ?, ?)");
  sponInsert.run("alice.testnet", 1700000000000, "1250000000000000000000");
  assert.throws(
    () => {
      sponInsert.run("alice.testnet", 1700000001000, "1250000000000000000000");
    },
    /UNIQUE constraint failed/i,
    `${engineName}: duplicate storage sponsorship must throw UNIQUE constraint error`
  );

  // 6. Payment events: chronological retrieval
  const evtInsert = db.prepare("INSERT INTO payment_events (id, invoice_id, event_type, payload_json, created_at) VALUES (?, ?, ?, ?, ?)");
  evtInsert.run("evt_1", "inv_parity_1", "DEPOSIT_DETECTED", "{}", 100);
  evtInsert.run("evt_2", "inv_parity_1", "SETTLED_ON_CHAIN", "{}", 200);

  const evts = db.prepare("SELECT * FROM payment_events WHERE invoice_id = ? ORDER BY created_at ASC").all("inv_parity_1");
  assert.equal(evts.length, 2);
  assert.equal(evts[0].id, "evt_1");
  assert.equal(evts[1].id, "evt_2");
}

describe("Database Backend Parity & Persistence Tests", () => {
  test("JsDatabase parity: executes all schema, indexing, and constraint assertions", () => {
    const jsDb = new JsDatabase(":memory:");
    runDatabaseAssertions(jsDb, "JsDatabase");
  });

  if (NativeDatabaseSync) {
    test("NativeDatabaseSync parity: executes all schema, indexing, and constraint assertions", () => {
      const nativeDb = setupNativeDb();
      runDatabaseAssertions(nativeDb, "NativeDatabaseSync");
    });
  }

  test("JsDatabase disk persistence across restarts", () => {
    const tmpFile = path.join(process.cwd(), `tmp_db_persist_test_${Date.now()}.json`);
    try {
      // 1. Initial process / run
      const db1 = new JsDatabase(tmpFile);
      db1.prepare(`
        INSERT INTO invoices (
          id, freelancer_id, freelancer_name, client_name, client_email,
          description, amount_usd, due_date, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        "inv_disk_test",
        "freelancer.testnet",
        "Alex Chen Design Studio",
        "Disk Test Client",
        "test@disk.com",
        "Disk Persistence Verification",
        185.50,
        "2026-12-01",
        1700000000000,
        1700000000000
      );
      db1.save();

      // Ensure file exists on disk
      assert.ok(fs.existsSync(tmpFile), "JSON database file must be written to disk");

      // 2. Simulated restart: create new database instance from disk file
      const db2 = new JsDatabase(tmpFile);
      const restored = db2.prepare("SELECT * FROM invoices WHERE id = ?").get("inv_disk_test");

      assert.ok(restored, "Restored instance must read invoice from disk");
      assert.equal(restored.id, "inv_disk_test");
      assert.equal(restored.freelancer_id, "freelancer.testnet");
      assert.equal(restored.freelancer_name, "Alex Chen Design Studio");
      assert.equal(restored.client_name, "Disk Test Client");
      assert.equal(restored.amount_usd, 185.50);
      assert.equal(restored.status, "PENDING");
    } finally {
      if (fs.existsSync(tmpFile)) {
        fs.unlinkSync(tmpFile);
      }
    }
  });
});

