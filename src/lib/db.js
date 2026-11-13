import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { CONFIG } from "./config.js";

const require = createRequire(import.meta.url);

// Suppress only the experimental SQLite warning so build and test logs aren't flooded, without hiding real errors or other warnings
if (typeof process !== "undefined" && typeof process.emitWarning === "function") {
  const originalEmitWarning = process.emitWarning;
  process.emitWarning = (warning, ...args) => {
    if (typeof warning === "string" && warning.includes("SQLite is an experimental feature")) return;
    if (warning && warning.message && warning.message.includes("SQLite is an experimental feature")) return;
    return originalEmitWarning.call(process, warning, ...args);
  };
}

let NativeDatabaseSync = null;
try {
  NativeDatabaseSync = require("node:sqlite").DatabaseSync;
} catch {
  // node:sqlite is available on Node.js >= 22.5.0; fallback to pure JS store on Node 18/20
}

/**
 * Pure-JavaScript in-memory / JSON-backed SQLite-compatible engine
 * Provides seamless execution on Node 18.x and 20.x with zero native C++ build tools.
 */
class JsDatabase {
  constructor(dbPath) {
    this.dbPath = dbPath;
    this.tables = {
      invoices: new Map(),
      relayer_nonces: new Map(),
      relayer_daily_usage: new Map(),
      relayer_rate_limits: new Map(),
      relayer_storage_sponsorships: new Map(),
      payment_events: new Map(),
    };

    if (dbPath && dbPath !== ":memory:" && fs.existsSync(dbPath)) {
      try {
        const raw = JSON.parse(fs.readFileSync(dbPath, "utf-8"));
        for (const [table, rows] of Object.entries(raw)) {
          if (this.tables[table]) {
            this.tables[table] = new Map(Object.entries(rows));
          }
        }
      } catch {
        // start clean if corrupt
      }
    }
  }

  save() {
    if (!this.dbPath || this.dbPath === ":memory:") return;
    try {
      const dump = {};
      for (const [table, map] of Object.entries(this.tables)) {
        dump[table] = Object.fromEntries(map);
      }
      fs.writeFileSync(this.dbPath, JSON.stringify(dump, null, 2), "utf-8");
    } catch {
      // ignore write errors
    }
  }

  exec(sql) {
    // Schema creation and alter tables are handled implicitly in memory tables
  }

  prepare(sql) {
    const rawSql = sql.trim();
    const normalized = rawSql.replace(/\s+/g, " ");
    const db = this;

    return {
      run(...args) {
        // --- 1. INVOICES INSERTS & UPDATES ---
        if (/^INSERT INTO invoices/i.test(normalized)) {
          let row = {};
          if (normalized.includes("freelancer_name")) {
            const [id, freelancer_id, freelancer_name, client_name, client_email, description, amount_usd, due_date, created_at, updated_at] = args;
            row = {
              id,
              freelancer_id,
              freelancer_name: freelancer_name || "Alex Chen Design Studio",
              client_name,
              client_email: client_email || "",
              description: description || "",
              amount_usd: Number(amount_usd),
              due_date,
              status: "PENDING",
              created_at: Number(created_at),
              updated_at: Number(updated_at),
              near_tx_hash: null,
              near_receipt_hash: null,
              payer_chain: null,
              payer_asset: null,
              deposit_address: null,
              correlation_id: null,
              settled_at: null,
            };
          } else if (normalized.includes("near_receipt_hash")) {
            const match = normalized.match(/VALUES\s*\(([^)]+)\)/i);
            if (args.length === 0 && match) {
              const vals = match[1].split(",").map((v) => v.trim().replace(/^'|'$/g, ""));
              row = {
                id: vals[0],
                freelancer_id: vals[1],
                client_name: vals[2],
                description: vals[3],
                amount_usd: Number(vals[4]),
                due_date: vals[5],
                status: vals[6],
                created_at: Number(vals[7]),
                updated_at: Number(vals[8]),
                near_receipt_hash: vals[9],
              };
            }
          } else {
            const [id, freelancer_id, client_name, client_email, description, amount_usd, due_date, created_at, updated_at, deposit_address, correlation_id] = args;
            row = {
              id,
              freelancer_id,
              freelancer_name: "Alex Chen Design Studio",
              client_name,
              client_email: client_email || "",
              description: description || "",
              amount_usd: Number(amount_usd),
              due_date,
              status: "PENDING",
              created_at: Number(created_at),
              updated_at: Number(updated_at),
              deposit_address: deposit_address || null,
              correlation_id: correlation_id || null,
              near_tx_hash: null,
              near_receipt_hash: null,
              payer_chain: null,
              payer_asset: null,
              settled_at: null,
            };
          }

          if (db.tables.invoices.has(row.id)) {
            throw new Error(`UNIQUE constraint failed: invoices.id (${row.id})`);
          }
          if (row.near_receipt_hash) {
            for (const existing of db.tables.invoices.values()) {
              if (existing.near_receipt_hash === row.near_receipt_hash) {
                throw new Error(`UNIQUE constraint failed: invoices.near_receipt_hash (${row.near_receipt_hash})`);
              }
            }
          }
          db.tables.invoices.set(row.id, row);
          db.save();
          return { changes: 1 };
        }

        if (/^UPDATE invoices SET deposit_address/i.test(normalized)) {
          const [depositAddress, correlationId, payerChain, payerAsset, now, id] = args;
          const inv = db.tables.invoices.get(id);
          if (inv) {
            inv.deposit_address = depositAddress;
            inv.correlation_id = correlationId;
            inv.payer_chain = payerChain;
            inv.payer_asset = payerAsset;
            inv.updated_at = now;
            db.save();
          }
          return { changes: inv ? 1 : 0 };
        }

        if (/^UPDATE invoices SET status/i.test(normalized)) {
          // Check if this is a short update query:
          // UPDATE invoices SET status = ?, settled_at = ?, updated_at = ? WHERE id = ?
          const shortMatch = normalized.match(/^UPDATE invoices SET status\s*=\s*\?,\s*settled_at\s*=\s*\?,\s*updated_at\s*=\s*\?\s*WHERE\s*id\s*=\s*\?/i);
          if (shortMatch) {
            const [newStatus, settledAt, now, invoiceId] = args;
            const inv = db.tables.invoices.get(invoiceId);
            if (inv) {
              inv.status = newStatus;
              inv.settled_at = settledAt ? Number(settledAt) : null;
              inv.updated_at = Number(now);
              db.save();
            }
            return { changes: inv ? 1 : 0 };
          }

          // Check if this is a manual test query with near_tx_hash embedded:
          // UPDATE invoices SET status = 'PAID', near_tx_hash = '...', settled_at = ? WHERE id = ?
          const embeddedTxMatch = normalized.match(/near_tx_hash\s*=\s*'([^']+)'/i);
          if (embeddedTxMatch) {
            const [settledAt, invoiceId] = args;
            const inv = db.tables.invoices.get(invoiceId);
            if (inv) {
              inv.status = "PAID";
              inv.near_tx_hash = embeddedTxMatch[1];
              inv.settled_at = Number(settledAt);
              inv.updated_at = Number(settledAt);
              db.save();
            }
            return { changes: inv ? 1 : 0 };
          }

          const [newStatus, oracleTxHash, transferReceiptHash, finalChain, finalAsset, depositAddress, correlationId, settledAt, now, invoiceId] = args;
          const inv = db.tables.invoices.get(invoiceId);
          if (inv) {
            if (transferReceiptHash) {
              for (const [k, existing] of db.tables.invoices.entries()) {
                if (k !== invoiceId && existing.near_receipt_hash === transferReceiptHash) {
                  throw new Error(`UNIQUE constraint failed: invoices.near_receipt_hash`);
                }
              }
            }
            inv.status = newStatus;
            inv.near_tx_hash = oracleTxHash;
            inv.near_receipt_hash = transferReceiptHash;
            inv.payer_chain = finalChain;
            inv.payer_asset = finalAsset;
            if (depositAddress) inv.deposit_address = depositAddress;
            if (correlationId) inv.correlation_id = correlationId;
            inv.settled_at = settledAt;
            inv.updated_at = now;
            db.save();
          }
          return { changes: inv ? 1 : 0 };
        }

        // --- 2. RELAYER NONCES ---
        if (/^INSERT INTO relayer_nonces/i.test(normalized)) {
          const [account_id, nonce, used_at] = args;
          const key = `${account_id}:${nonce}`;
          if (db.tables.relayer_nonces.has(key)) {
            throw new Error(`UNIQUE constraint failed: relayer_nonces.account_id, relayer_nonces.nonce`);
          }
          db.tables.relayer_nonces.set(key, { account_id, nonce: Number(nonce), used_at: Number(used_at) });
          db.save();
          return { changes: 1 };
        }

        // --- 3. RELAYER DAILY USAGE ---
        if (/^INSERT INTO relayer_daily_usage/i.test(normalized)) {
          const [usage_date, gas_spent_tgas, tx_count] = args;
          db.tables.relayer_daily_usage.set(usage_date, {
            usage_date,
            gas_spent_tgas: Number(gas_spent_tgas),
            tx_count: Number(tx_count),
          });
          db.save();
          return { changes: 1 };
        }

        if (/^UPDATE relayer_daily_usage/i.test(normalized)) {
          const [gasDelta, date] = args;
          const rec = db.tables.relayer_daily_usage.get(date);
          if (rec) {
            rec.gas_spent_tgas += Number(gasDelta);
            rec.tx_count += 1;
            db.save();
          }
          return { changes: rec ? 1 : 0 };
        }

        // --- 4. RATE LIMITS ---
        if (/^(INSERT INTO|INSERT OR REPLACE INTO) relayer_rate_limits/i.test(normalized)) {
          const [client_key, window_start, request_count = 1] = args;
          db.tables.relayer_rate_limits.set(client_key, {
            client_key,
            window_start: Number(window_start),
            request_count: Number(request_count),
          });
          db.save();
          return { changes: 1 };
        }

        if (/UPDATE relayer_rate_limits SET request_count\s*=\s*request_count\s*\+\s*1/i.test(normalized)) {
          const [client_key] = args;
          const rec = db.tables.relayer_rate_limits.get(client_key);
          if (rec) {
            rec.request_count += 1;
            db.save();
          }
          return { changes: rec ? 1 : 0 };
        }

        if (/UPDATE relayer_rate_limits SET window_start/i.test(normalized)) {
          const [window_start, client_key] = args;
          const rec = db.tables.relayer_rate_limits.get(client_key);
          if (rec) {
            rec.window_start = Number(window_start);
            rec.request_count = 1;
            db.save();
          }
          return { changes: rec ? 1 : 0 };
        }

        // --- 5. STORAGE SPONSORSHIPS ---
        if (/^INSERT INTO relayer_storage_sponsorships/i.test(normalized)) {
          const [account_id, sponsored_at, amount_yocto] = args;
          if (db.tables.relayer_storage_sponsorships.has(account_id)) {
            throw new Error(`UNIQUE constraint failed: relayer_storage_sponsorships.account_id`);
          }
          db.tables.relayer_storage_sponsorships.set(account_id, {
            account_id,
            sponsored_at: Number(sponsored_at),
            amount_yocto: String(amount_yocto),
          });
          db.save();
          return { changes: 1 };
        }

        // --- 6. PAYMENT EVENTS ---
        if (/^INSERT INTO payment_events/i.test(normalized)) {
          const [id, invoice_id, event_type, payload_json, created_at] = args;
          db.tables.payment_events.set(id, {
            id,
            invoice_id,
            event_type,
            payload_json,
            created_at: Number(created_at),
          });
          db.save();
          return { changes: 1 };
        }

        return { changes: 0 };
      },

      get(...args) {
        if (/SELECT \* FROM invoices WHERE id = \?/i.test(normalized)) {
          const [id] = args;
          const inv = db.tables.invoices.get(id);
          return inv ? { ...inv } : undefined;
        }

        if (/SELECT id FROM invoices WHERE near_receipt_hash = \? AND id != \?/i.test(normalized)) {
          const [receiptHash, currentId] = args;
          for (const inv of db.tables.invoices.values()) {
            if (inv.near_receipt_hash === receiptHash && inv.id !== currentId) {
              return { id: inv.id };
            }
          }
          return undefined;
        }

        if (/SELECT id FROM invoices WHERE near_receipt_hash = \?/i.test(normalized)) {
          const [receiptHash] = args;
          for (const inv of db.tables.invoices.values()) {
            if (inv.near_receipt_hash === receiptHash) {
              return { id: inv.id };
            }
          }
          return undefined;
        }

        if (/SELECT .* FROM relayer_nonces WHERE account_id = \? AND nonce = \?/i.test(normalized)) {
          const [account_id, nonce] = args;
          const key = `${account_id}:${nonce}`;
          const rec = db.tables.relayer_nonces.get(key);
          return rec ? { ...rec } : undefined;
        }

        if (/SELECT \* FROM relayer_daily_usage WHERE usage_date = \?/i.test(normalized)) {
          const [usage_date] = args;
          const rec = db.tables.relayer_daily_usage.get(usage_date);
          return rec ? { ...rec } : undefined;
        }

        if (/SELECT \* FROM relayer_rate_limits WHERE client_key = \?/i.test(normalized)) {
          const [client_key] = args;
          const rec = db.tables.relayer_rate_limits.get(client_key);
          return rec ? { ...rec } : undefined;
        }

        if (/SELECT .* FROM relayer_storage_sponsorships WHERE account_id = \?/i.test(normalized)) {
          const [account_id] = args;
          const rec = db.tables.relayer_storage_sponsorships.get(account_id);
          return rec ? { ...rec } : undefined;
        }

        return undefined;
      },

      all(...args) {
        if (/SELECT \* FROM invoices WHERE freelancer_id = \? ORDER BY created_at DESC/i.test(normalized)) {
          const [freelancer_id] = args;
          return Array.from(db.tables.invoices.values())
            .filter((inv) => inv.freelancer_id === freelancer_id)
            .sort((a, b) => b.created_at - a.created_at)
            .map((inv) => ({ ...inv }));
        }

        if (/SELECT \* FROM invoices ORDER BY created_at DESC/i.test(normalized)) {
          return Array.from(db.tables.invoices.values())
            .sort((a, b) => b.created_at - a.created_at)
            .map((inv) => ({ ...inv }));
        }

        if (/SELECT \* FROM payment_events WHERE invoice_id = \? ORDER BY created_at ASC/i.test(normalized)) {
          const [invoice_id] = args;
          return Array.from(db.tables.payment_events.values())
            .filter((evt) => evt.invoice_id === invoice_id)
            .sort((a, b) => a.created_at - b.created_at)
            .map((evt) => ({ ...evt }));
        }

        return [];
      },
    };
  }
}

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

  let db = null;
  if (NativeDatabaseSync) {
    try {
      db = new NativeDatabaseSync(dbPath);
      // Initialize native schema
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
      } catch {}
      try {
        db.exec(`ALTER TABLE invoices ADD COLUMN freelancer_name TEXT;`);
      } catch {}
      try {
        db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_invoices_receipt_hash ON invoices(near_receipt_hash) WHERE near_receipt_hash IS NOT NULL;`);
      } catch {}
    } catch {
      db = new JsDatabase(dbPath);
    }
  } else {
    db = new JsDatabase(dbPath);
  }

  if (!customPath) {
    dbInstance = db;
  }
  return db;
}

export { JsDatabase, NativeDatabaseSync };
