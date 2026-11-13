import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { AsyncDatabaseAdapter } from "../src/lib/db-async.js";
import { JsDatabase, NativeDatabaseSync } from "../src/lib/db.js";

describe("Async Database Adapter Parity Tests", () => {
  const backends = [
    { name: "JsDatabase (Async Adapter)", create: () => new JsDatabase(":memory:") },
  ];

  if (NativeDatabaseSync) {
    backends.push({
      name: "NativeDatabaseSync (Async Adapter)",
      create: () => {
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
        `);
        return db;
      }
    });
  }

  for (const backend of backends) {
    test(`${backend.name} parity: supports full async invoice lifecycle`, async () => {
      const syncDb = backend.create();
      const asyncDb = new AsyncDatabaseAdapter(syncDb);

      const testInvoice = {
        id: `inv_async_${Date.now()}`,
        freelancer_id: "alex.near",
        freelancer_name: "Alex Rivera",
        client_name: "Acme Corp",
        client_email: "billing@acme.com",
        description: "Async database integration",
        amount_usd: 1500.0,
        due_date: "2026-11-20",
        status: "PENDING",
        created_at: 1700000000,
        updated_at: 1700000000
      };

      // 1. Insert invoice asynchronously
      await asyncDb.insertInvoice(testInvoice);

      // 2. Fetch invoice asynchronously
      const fetched = await asyncDb.getInvoiceById(testInvoice.id);
      assert.ok(fetched, "Invoice should be found");
      assert.equal(fetched.id, testInvoice.id);
      assert.equal(fetched.freelancer_name, "Alex Rivera");
      assert.equal(fetched.amount_usd, 1500.0);
      assert.equal(fetched.status, "PENDING");

      // 3. Update invoice status asynchronously
      const settledAt = 1700050000;
      await asyncDb.updateInvoiceStatus(testInvoice.id, "PAID", settledAt);

      const updated = await asyncDb.getInvoiceById(testInvoice.id);
      assert.equal(updated.status, "PAID");
      assert.equal(updated.settled_at, settledAt);

      // 4. List invoices
      const list = await asyncDb.listInvoices("alex.near");
      assert.ok(list.length >= 1, "Should list at least 1 invoice");
      assert.equal(list[0].id, testInvoice.id);
    });
  }
});

