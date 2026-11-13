import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { CONFIG } from "./config.js";
import { getDb, JsDatabase, NativeDatabaseSync } from "./db.js";

const require = createRequire(import.meta.url);

/**
 * Async Unified Database Adapter supporting:
 * 1. Hosted PostgreSQL (via pg / DATABASE_URL)
 * 2. Native node:sqlite (DatabaseSync)
 * 3. Pure JavaScript disk/memory fallback (Node 18/20)
 */
export class AsyncUnifiedDatabase {
  constructor({ type = "auto", dbPath = null, connectionString = null, syncDb = null } = {}) {
    this.type = type;
    this.connectionString = connectionString || process.env.DATABASE_URL;
    this.syncDb = syncDb;
    this.pgPool = null;

    if (this.connectionString && (this.type === "postgres" || this.type === "auto")) {
      try {
        const { Pool } = require("pg");
        this.pgPool = new Pool({ connectionString: this.connectionString });
        this.type = "postgres";
      } catch (err) {
        if (this.type === "postgres") throw err;
        this.type = "sqlite";
      }
    }

    if (!this.pgPool) {
      if (!this.syncDb) {
        this.syncDb = getDb(dbPath);
      }
      this.type = this.syncDb instanceof JsDatabase ? "js_fallback" : "sqlite_native";
    }
  }

  async initSchema() {
    if (this.type === "postgres") {
      await this.pgPool.query(`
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
          created_at BIGINT NOT NULL,
          updated_at BIGINT NOT NULL,
          near_tx_hash TEXT,
          near_receipt_hash TEXT UNIQUE,
          payer_chain TEXT,
          payer_asset TEXT,
          deposit_address TEXT,
          correlation_id TEXT,
          settled_at BIGINT
        );
      `);
      return;
    }

    // SQLite / JsDatabase schema
    this.syncDb.exec(`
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
  }

  async insertInvoice(inv) {
    if (this.type === "postgres") {
      const res = await this.pgPool.query(
        `INSERT INTO invoices (
          id, freelancer_id, freelancer_name, client_name, client_email,
          description, amount_usd, due_date, status, created_at, updated_at,
          near_tx_hash, near_receipt_hash, payer_chain, payer_asset,
          deposit_address, correlation_id, settled_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18) RETURNING *`,
        [
          inv.id, inv.freelancer_id, inv.freelancer_name || null, inv.client_name,
          inv.client_email || null, inv.description, inv.amount_usd, inv.due_date,
          inv.status || "PENDING", inv.created_at || Date.now(), inv.updated_at || Date.now(),
          inv.near_tx_hash || null, inv.near_receipt_hash || null, inv.payer_chain || null,
          inv.payer_asset || null, inv.deposit_address || null, inv.correlation_id || null,
          inv.settled_at || null
        ]
      );
      return res.rows[0];
    }

    const stmt = this.syncDb.prepare(`
      INSERT INTO invoices (
        id, freelancer_id, freelancer_name, client_name, client_email,
        description, amount_usd, due_date, status, created_at, updated_at,
        near_tx_hash, near_receipt_hash, payer_chain, payer_asset,
        deposit_address, correlation_id, settled_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      inv.id, inv.freelancer_id, inv.freelancer_name || null, inv.client_name,
      inv.client_email || null, inv.description, inv.amount_usd, inv.due_date,
      inv.status || "PENDING", inv.created_at || Date.now(), inv.updated_at || Date.now(),
      inv.near_tx_hash || null, inv.near_receipt_hash || null, inv.payer_chain || null,
      inv.payer_asset || null, inv.deposit_address || null, inv.correlation_id || null,
      inv.settled_at || null
    );
    return inv;
  }

  async getInvoiceById(id) {
    if (this.type === "postgres") {
      const res = await this.pgPool.query(`SELECT * FROM invoices WHERE id = $1`, [id]);
      return res.rows[0] || null;
    }
    const stmt = this.syncDb.prepare(`SELECT * FROM invoices WHERE id = ?`);
    return stmt.get(id) || null;
  }

  async updateInvoiceStatus(id, status, settledAt = null) {
    const now = Date.now();
    if (this.type === "postgres") {
      const res = await this.pgPool.query(
        `UPDATE invoices SET status = $1, settled_at = $2, updated_at = $3 WHERE id = $4 RETURNING *`,
        [status, settledAt, now, id]
      );
      return res.rows[0] || null;
    }
    const stmt = this.syncDb.prepare(`
      UPDATE invoices SET status = ?, settled_at = ?, updated_at = ? WHERE id = ?
    `);
    stmt.run(status, settledAt, now, id);
    return this.getInvoiceById(id);
  }

  async listInvoices(freelancerId = null) {
    if (this.type === "postgres") {
      if (freelancerId) {
        const res = await this.pgPool.query(
          `SELECT * FROM invoices WHERE freelancer_id = $1 ORDER BY created_at DESC`,
          [freelancerId]
        );
        return res.rows;
      }
      const res = await this.pgPool.query(`SELECT * FROM invoices ORDER BY created_at DESC`);
      return res.rows;
    }

    if (freelancerId) {
      const stmt = this.syncDb.prepare(
        `SELECT * FROM invoices WHERE freelancer_id = ? ORDER BY created_at DESC`
      );
      return stmt.all(freelancerId);
    }
    const stmt = this.syncDb.prepare(`SELECT * FROM invoices ORDER BY created_at DESC`);
    return stmt.all();
  }

  async close() {
    if (this.pgPool) {
      await this.pgPool.end();
    }
  }
}

