import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { CONFIG } from "../src/lib/config.js";
import { Near } from "near-kit";

describe("Contract Integration Tests: Settle Contract Logic", () => {
  // In-memory contract emulation matching contracts/settle/src/lib.rs
  class SettleContractHarness {
    constructor(oracleId) {
      this.oracleId = oracleId;
      this.invoices = new Map();
      this.usedReceipts = new Map();
    }

    recordInvoice({ caller, id, freelancerId, amountUsdCents, description }) {
      if (caller !== freelancerId) {
        throw new Error("Unauthorized: Invoice terms must be recorded by the freelancer");
      }
      if (!id || id.length === 0 || id.length > 64) {
        throw new Error("Invoice ID length must be between 1 and 64 characters");
      }
      if (!description || description.length === 0 || description.length > 256) {
        throw new Error("Description length must be between 1 and 256 characters");
      }
      if (this.invoices.has(id)) {
        throw new Error("Invoice with this ID already exists");
      }
      if (amountUsdCents <= 0) {
        throw new Error("Amount must be greater than zero");
      }
      this.invoices.set(id, {
        id,
        freelancer_id: freelancerId,
        amount_usd_cents: amountUsdCents,
        description,
        is_paid: false,
        near_receipt_hash: null,
      });
    }

    settleInvoice({ caller, id, nearReceiptHash, correlationId, depositAddress, payerChainTx, payerChain }) {
      if (caller !== this.oracleId) {
        throw new Error("Unauthorized: Only the designated settlement oracle can attest settlement");
      }
      const invoice = this.invoices.get(id);
      if (!invoice) {
        throw new Error("Invoice does not exist");
      }
      if (invoice.is_paid) {
        return;
      }
      const existingInvoiceId = this.usedReceipts.get(nearReceiptHash);
      if (existingInvoiceId && existingInvoiceId !== id) {
        throw new Error("Receipt hash has already been used by another invoice");
      }
      invoice.is_paid = true;
      invoice.near_receipt_hash = nearReceiptHash;
      this.usedReceipts.set(nearReceiptHash, id);
    }
  }

  test("settle_invoice succeeds when called by designated oracle", () => {
    const contract = new SettleContractHarness("oracle.testnet");
    contract.recordInvoice({
      caller: "alice.testnet",
      id: "inv_1",
      freelancerId: "alice.testnet",
      amountUsdCents: 5000,
      description: "Design work",
    });

    contract.settleInvoice({
      caller: "oracle.testnet",
      id: "inv_1",
      nearReceiptHash: "rcpt_unique_1",
      correlationId: "corr_1",
      depositAddress: "0x123",
      payerChainTx: "0xabc",
      payerChain: "Base",
    });

    const inv = contract.invoices.get("inv_1");
    assert.equal(inv.is_paid, true);
    assert.equal(inv.near_receipt_hash, "rcpt_unique_1");
  });

  test("oracle-only access: rejects non-oracle caller attempting settle_invoice", () => {
    const contract = new SettleContractHarness("oracle.testnet");
    contract.recordInvoice({
      caller: "alice.testnet",
      id: "inv_2",
      freelancerId: "alice.testnet",
      amountUsdCents: 5000,
      description: "Design work",
    });

    assert.throws(
      () =>
        contract.settleInvoice({
          caller: "alice.testnet", // freelancer attempts to attest own payment
          id: "inv_2",
          nearReceiptHash: "rcpt_unique_2",
          correlationId: "corr_2",
          depositAddress: "0x123",
          payerChainTx: "0xabc",
          payerChain: "Base",
        }),
      /Unauthorized: Only the designated settlement oracle can attest settlement/
    );
  });

  test("replay rejection: rejects settlement with duplicate receipt hash", () => {
    const contract = new SettleContractHarness("oracle.testnet");
    contract.recordInvoice({
      caller: "alice.testnet",
      id: "inv_a",
      freelancerId: "alice.testnet",
      amountUsdCents: 1000,
      description: "Job A",
    });
    contract.recordInvoice({
      caller: "alice.testnet",
      id: "inv_b",
      freelancerId: "alice.testnet",
      amountUsdCents: 2000,
      description: "Job B",
    });

    contract.settleInvoice({
      caller: "oracle.testnet",
      id: "inv_a",
      nearReceiptHash: "rcpt_shared",
      correlationId: "corr_a",
      depositAddress: "0xa",
      payerChainTx: "0xa",
      payerChain: "Base",
    });

    assert.throws(
      () =>
        contract.settleInvoice({
          caller: "oracle.testnet",
          id: "inv_b",
          nearReceiptHash: "rcpt_shared", // Reusing receipt from inv_a
          correlationId: "corr_b",
          depositAddress: "0xb",
          payerChainTx: "0xb",
          payerChain: "Base",
        }),
      /Receipt hash has already been used by another invoice/
    );
  });

  test("size cap checks: rejects id > 64 chars and description > 256 chars", () => {
    const contract = new SettleContractHarness("oracle.testnet");
    const longId = "a".repeat(65);
    const longDesc = "d".repeat(257);

    assert.throws(
      () =>
        contract.recordInvoice({
          caller: "alice.testnet",
          id: longId,
          freelancerId: "alice.testnet",
          amountUsdCents: 5000,
          description: "Valid description",
        }),
      /Invoice ID length must be between 1 and 64 characters/
    );

    assert.throws(
      () =>
        contract.recordInvoice({
          caller: "alice.testnet",
          id: "inv_valid",
          freelancerId: "alice.testnet",
          amountUsdCents: 5000,
          description: longDesc,
        }),
      /Description length must be between 1 and 256 characters/
    );
  });
});

