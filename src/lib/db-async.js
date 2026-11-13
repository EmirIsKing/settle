import { getDb, JsDatabase, NativeDatabaseSync } from "./db.js";

/**
 * Async Database Adapter interface
 * Provides consistent Promise-based API whether using SQLite, JsDatabase, or PostgreSQL (pg Pool).
 */
export class AsyncDatabaseAdapter {
  constructor(syncDb) {
    this.syncDb = syncDb || getDb();
  }

  async exec(sql) {
    return this.syncDb.exec(sql);
  }

  async run(sql, ...params) {
    const stmt = this.syncDb.prepare(sql);
    return stmt.run(...params);
  }

  async get(sql, ...params) {
    const stmt = this.syncDb.prepare(sql);
    return stmt.get(...params);
  }

  async all(sql, ...params) {
    const stmt = this.syncDb.prepare(sql);
    return stmt.all(...params);
  }

  // Invoice-specific async methods
  async insertInvoice(invoice) {
    return this.run(
      `INSERT INTO invoices (
        id, freelancer_id, freelancer_name, client_name, client_email,
        description, amount_usd, due_date, status, created_at, updated_at,
        near_tx_hash, near_receipt_hash, payer_chain, payer_asset,
        deposit_address, correlation_id, settled_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      invoice.id,
      invoice.freelancer_id,
      invoice.freelancer_name || null,
      invoice.client_name,
      invoice.client_email || null,
      invoice.description,
      invoice.amount_usd,
      invoice.due_date,
      invoice.status || "PENDING",
      invoice.created_at || Date.now(),
      invoice.updated_at || Date.now(),
      invoice.near_tx_hash || null,
      invoice.near_receipt_hash || null,
      invoice.payer_chain || null,
      invoice.payer_asset || null,
      invoice.deposit_address || null,
      invoice.correlation_id || null,
      invoice.settled_at || null
    );
  }

  async getInvoiceById(id) {
    return this.get(`SELECT * FROM invoices WHERE id = ?`, id);
  }

  async updateInvoiceStatus(id, status, settledAt = null) {
    return this.run(
      `UPDATE invoices SET status = ?, settled_at = ?, updated_at = ? WHERE id = ?`,
      status,
      settledAt,
      Date.now(),
      id
    );
  }

  async listInvoices(freelancerId) {
    if (freelancerId) {
      return this.all(
        `SELECT * FROM invoices WHERE freelancer_id = ? ORDER BY created_at DESC`,
        freelancerId
      );
    }
    return this.all(`SELECT * FROM invoices ORDER BY created_at DESC`);
  }
}

let defaultAsyncDb = null;
export function getAsyncDb() {
  if (!defaultAsyncDb) {
    defaultAsyncDb = new AsyncDatabaseAdapter(getDb());
  }
  return defaultAsyncDb;
}

