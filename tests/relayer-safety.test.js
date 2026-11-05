import { test, describe, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { getDb } from "../src/lib/db.js";
import { createInvoice, getInvoice, exportAccountantCsv } from "../src/lib/invoices.js";
import { validateDelegateAction, relayDelegateAction, sponsorStorageDeposit } from "../src/lib/relayer.js";
import { reconcilePaymentStatus, INVOICE_STATUS, verifyNearUsdcReceipt, verifyNearTokenTransferTx, getExplorerUrl } from "../src/lib/reconciliation.js";
import { CONFIG } from "../src/lib/config.js";

describe("Settle Backend & Relayer Safety Tests", () => {
  let db;

  beforeEach(() => {
    CONFIG.mode = "offline";
    CONFIG.relayerPrivateKey = "";
    CONFIG.oraclePrivateKey = "";
    CONFIG.bridgeSimulatorPrivateKey = "";
    db = getDb(":memory:");
  });

  describe("3a: Invoice Creation & Terms Immutability", () => {
    test("creates an invoice with tamper-proof terms and initial PENDING status", () => {
      const invoice = createInvoice({
        freelancerId: "alice.testnet",
        clientName: "Acme Corp",
        clientEmail: "billing@acme.com",
        description: "Web3 Integration Services",
        amountUsd: 250.0,
        dueDate: "2026-11-20",
        db
      });

      assert.ok(invoice.id.startsWith("inv_"));
      assert.equal(invoice.freelancer_id, "alice.testnet");
      assert.equal(invoice.client_name, "Acme Corp");
      assert.equal(invoice.amount_usd, 250.0);
      assert.equal(invoice.status, "PENDING");

      const fetched = getInvoice(invoice.id, db);
      assert.deepEqual(fetched, invoice);
    });

    test("rejects invalid invoice creation arguments", () => {
      assert.throws(() => createInvoice({ clientName: "Acme", amountUsd: 100, dueDate: "2026-11-20", db }), /freelancerId is required/);
      assert.throws(() => createInvoice({ freelancerId: "alice.testnet", clientName: "Acme", amountUsd: -50, dueDate: "2026-11-20", db }), /amountUsd must be positive/);
    });
  });

  describe("3c: Relayer Safety Rules (near-relayer-safety)", () => {
    test("accepts valid freelancer-signed delegate action for settle contract with allowed method", async () => {
      const validAction = {
        senderId: "alice.testnet",
        receiverId: CONFIG.settleContractId,
        nonce: 1,
        maxBlockHeight: 120000000,
        signature: "ed25519:validSignatureMock",
        actions: [
          {
            type: "FunctionCall",
            methodName: "record_invoice",
            deposit: "0",
            gas: 30
          }
        ]
      };

      const result = await relayDelegateAction({ delegateAction: validAction, db });
      assert.equal(result.status, "RELAYED");
      assert.ok(result.transactionHash);
      assert.equal(result.relayedBy, CONFIG.relayerAccountId);
    });

    test("RULE 2: Rejects calls to any contract other than Settle", async () => {
      const rogueContractAction = {
        senderId: "alice.testnet",
        receiverId: "malicious-contract.testnet",
        nonce: 2,
        maxBlockHeight: 120000000,
        signature: "ed25519:validSignatureMock",
        actions: [{ type: "FunctionCall", methodName: "record_invoice", deposit: "0", gas: 30 }]
      };

      await assert.rejects(
        async () => relayDelegateAction({ delegateAction: rogueContractAction, db }),
        /RELAYER_REJECTED: Receiver 'malicious-contract.testnet' is not in the allowed contracts whitelist/
      );
    });

    test("RULE 3: Rejects disallowed methods or transfer actions", async () => {
      const disallowedMethodAction = {
        senderId: "alice.testnet",
        receiverId: CONFIG.settleContractId,
        nonce: 3,
        maxBlockHeight: 120000000,
        signature: "ed25519:validSignatureMock",
        actions: [{ type: "FunctionCall", methodName: "drain_funds", deposit: "0", gas: 30 }]
      };

      await assert.rejects(
        async () => relayDelegateAction({ delegateAction: disallowedMethodAction, db }),
        /RELAYER_REJECTED: Method 'drain_funds' is not permitted/
      );

      const transferAction = {
        senderId: "alice.testnet",
        receiverId: CONFIG.settleContractId,
        nonce: 4,
        maxBlockHeight: 120000000,
        signature: "ed25519:validSignatureMock",
        actions: [{ type: "Transfer", amount: "1000000000000000000000000" }]
      };

      await assert.rejects(
        async () => relayDelegateAction({ delegateAction: transferAction, db }),
        /RELAYER_REJECTED: Action type 'Transfer' is strictly disallowed/
      );
    });

    test("RULE 4: Rejects calls with attached deposit or excessive gas", async () => {
      const attachedDepositAction = {
        senderId: "alice.testnet",
        receiverId: CONFIG.settleContractId,
        nonce: 5,
        maxBlockHeight: 120000000,
        signature: "ed25519:validSignatureMock",
        actions: [{ type: "FunctionCall", methodName: "record_invoice", deposit: "1000000000000000000", gas: 30 }]
      };

      await assert.rejects(
        async () => relayDelegateAction({ delegateAction: attachedDepositAction, db }),
        /Attached deposit of 1000000000000000000 yoctoNEAR exceeds maximum allowed/
      );
    });

    test("RULE 5: Rejects replay of same nonce", async () => {
      const action = {
        senderId: "alice.testnet",
        receiverId: CONFIG.settleContractId,
        nonce: 99,
        maxBlockHeight: 120000000,
        signature: "ed25519:validSignatureMock",
        actions: [{ type: "FunctionCall", methodName: "record_invoice", deposit: "0", gas: 20 }]
      };

      const firstResult = await relayDelegateAction({ delegateAction: action, db });
      assert.equal(firstResult.status, "RELAYED");

      await assert.rejects(
        async () => relayDelegateAction({ delegateAction: action, db }),
        /Replay attack detected. Nonce 99 for account alice.testnet has already been used/
      );
    });

    test("ABUSE LIMIT: Rejects when rate limit is exceeded", async () => {
      const clientIp = "192.168.1.50";
      for (let i = 1; i <= CONFIG.rateLimitMaxRequestsPerWindow; i++) {
        await relayDelegateAction({
          delegateAction: {
            senderId: "bob.testnet",
            receiverId: CONFIG.settleContractId,
            nonce: 1000 + i,
            maxBlockHeight: 120000000,
            signature: "ed25519:validSignatureMock",
            actions: [{ type: "FunctionCall", methodName: "record_invoice", deposit: "0", gas: 10 }]
          },
          clientIp,
          db
        });
      }

      await assert.rejects(
        async () => relayDelegateAction({
          delegateAction: {
            senderId: "bob.testnet",
            receiverId: CONFIG.settleContractId,
            nonce: 1099,
            maxBlockHeight: 120000000,
            signature: "ed25519:validSignatureMock",
            actions: [{ type: "FunctionCall", methodName: "record_invoice", deposit: "0", gas: 10 }]
          },
          clientIp,
          db
        }),
        /Rate limit exceeded. Please wait before retrying/
      );
    });
  });

  describe("3c: Storage Deposit Sponsorship Narrow Exception", () => {
    test("sponsors storage_deposit for configured USDC contract with fixed amount once", async () => {
      const res = await sponsorStorageDeposit({
        targetContract: CONFIG.usdcContractId,
        methodName: "storage_deposit",
        accountId: "new-freelancer.testnet",
        amountYocto: CONFIG.storageDepositAmountYocto.toString(),
        db
      });

      assert.equal(res.status, "SPONSORED");
      assert.equal(res.accountId, "new-freelancer.testnet");
      assert.equal(res.targetContract, CONFIG.usdcContractId);
      assert.equal(res.amountYocto, CONFIG.storageDepositAmountYocto.toString());
    });

    test("REJECTS storage sponsorship to any contract other than configured USDC", async () => {
      await assert.rejects(
        async () => sponsorStorageDeposit({
          targetContract: "random-token.testnet",
          methodName: "storage_deposit",
          accountId: "user.testnet",
          amountYocto: CONFIG.storageDepositAmountYocto.toString(),
          db
        }),
        /STORAGE_SPONSOR_REJECTED: Storage sponsorship is strictly restricted to configured USDC contract/
      );
    });

    test("REJECTS methods other than storage_deposit", async () => {
      await assert.rejects(
        async () => sponsorStorageDeposit({
          targetContract: CONFIG.usdcContractId,
          methodName: "ft_transfer",
          accountId: "user.testnet",
          amountYocto: CONFIG.storageDepositAmountYocto.toString(),
          db
        }),
        /STORAGE_SPONSOR_REJECTED: Method 'ft_transfer' is not permitted/
      );
    });

    test("REJECTS amounts other than fixed storage deposit (0.00125 NEAR)", async () => {
      await assert.rejects(
        async () => sponsorStorageDeposit({
          targetContract: CONFIG.usdcContractId,
          methodName: "storage_deposit",
          accountId: "user.testnet",
          amountYocto: "5000000000000000000000000", // 5 NEAR
          db
        }),
        /STORAGE_SPONSOR_REJECTED: Invalid sponsorship amount/
      );
    });

    test("REJECTS duplicate sponsorship for the same account (once per account)", async () => {
      await sponsorStorageDeposit({
        targetContract: CONFIG.usdcContractId,
        methodName: "storage_deposit",
        accountId: "single-grant.testnet",
        amountYocto: CONFIG.storageDepositAmountYocto.toString(),
        db
      });

      await assert.rejects(
        async () => sponsorStorageDeposit({
          targetContract: CONFIG.usdcContractId,
          methodName: "storage_deposit",
          accountId: "single-grant.testnet",
          amountYocto: CONFIG.storageDepositAmountYocto.toString(),
          db
        }),
        /STORAGE_SPONSOR_REJECTED: Account 'single-grant.testnet' has already received storage deposit sponsorship/
      );
    });
  });

  describe("3d: Receipt Verification, Oracle Attestation & Reconciliation", () => {
    test("verifies receipt and oracle-attests payment with correlationId, depositAddress, and explorer links", async () => {
      const invoice = createInvoice({
        freelancerId: "charlie.testnet",
        clientName: "Global Solutions Inc",
        amountUsd: 500.0,
        dueDate: "2026-11-30",
        db
      });

      const nearReceiptHash = "near_receipt_sample_789";
      const correlationId = "corr_1click_abc123";
      const depositAddress = "0x_deposit_base_xyz";
      const payerChainTx = "0x9876_origin_tx";

      // 1. Initial reconciliation to PAID
      const res1 = await reconcilePaymentStatus({
        invoiceId: invoice.id,
        newStatus: INVOICE_STATUS.PAID,
        nearReceiptHash,
        correlationId,
        depositAddress,
        payerChainTx,
        payerChain: "Base",
        payerAsset: "USDC",
        db
      });

      assert.equal(res1.idempotentSkip, false);
      assert.equal(res1.attestedBy, CONFIG.oracleAccountId);
      assert.equal(res1.invoice.status, "PAID");
      assert.equal(res1.invoice.deposit_address, depositAddress);
      assert.equal(res1.invoice.correlation_id, correlationId);
      assert.ok(res1.invoice.nearExplorerUrl.includes(res1.oracleTxHash));
      assert.ok(res1.invoice.originExplorerUrl.includes("basescan.org/tx/0x9876"));

      // 2. Second call (Idempotency)
      const res2 = await reconcilePaymentStatus({
        invoiceId: invoice.id,
        newStatus: INVOICE_STATUS.PAID,
        nearReceiptHash,
        correlationId,
        depositAddress,
        payerChainTx,
        payerChain: "Base",
        payerAsset: "USDC",
        db
      });

      assert.equal(res2.idempotentSkip, true);
      assert.equal(res2.invoice.status, "PAID");
    });

    test("exports accountant CSV in offline mode with SIMULATED labels and ZERO 'REAL' occurrences", () => {
      const db = getDb(":memory:");
      CONFIG.mode = "offline";

      const inv = createInvoice({
        freelancerId: "david.testnet",
        clientName: "Alpha Capital",
        description: "Smart Contract Audit",
        amountUsd: 1200.0,
        dueDate: "2026-12-01",
        db
      });

      // Settle invoice in offline mode (simulated hash)
      db.prepare(`
        UPDATE invoices
        SET status = 'PAID', near_tx_hash = 'sim_oracle_tx_abc123', settled_at = ?
        WHERE id = ?
      `).run(Date.now(), inv.id);

      const csv = exportAccountantCsv("david.testnet", db);
      assert.ok(csv.includes("Invoice ID,Date Created,Due Date,Client Name,Description,Amount (USD),Status,Settlement Asset,Payer Chain,Token transfer tx,Token transfer explorer URL,NEAR Tx Hash,Oracle explorer URL,Settled Date,Cross-chain leg,NEAR Settlement leg"));
      assert.ok(csv.includes("Alpha Capital"));
      assert.ok(csv.includes("1200.00"));
      assert.ok(csv.includes("OFFLINE MODE"), "Header disclaimer must indicate OFFLINE MODE");
      assert.ok(csv.includes("SIMULATED (offline mode)"), "Settlement leg must be labeled SIMULATED (offline mode)");
      assert.ok(!csv.includes("REAL"), "Offline run must NOT emit 'REAL' anywhere in the ledger");
    });

    test("exports accountant CSV in testnet mode with REAL label ONLY for verified NEAR tx", () => {
      const db = getDb(":memory:");
      CONFIG.mode = "testnet";

      try {
        const inv = createInvoice({
          freelancerId: "david.testnet",
          clientName: "Beta Labs",
          description: "Integration Consulting",
          amountUsd: 150.0,
          dueDate: "2026-12-01",
          db
        });

        // Settle invoice with a REAL on-chain hash
        db.prepare(`
          UPDATE invoices
          SET status = 'PAID', near_tx_hash = '8xbjf3cmNuLJaWrSNkSyhTqpYchTThotHfGVakfHgALy', settled_at = ?
          WHERE id = ?
        `).run(Date.now(), inv.id);

        const csv = exportAccountantCsv("david.testnet", db);
        assert.ok(csv.includes("REAL (NEAR Testnet)"), "Must emit REAL for verified NEAR testnet transaction");
        assert.ok(csv.includes("SIMULATED (No 1Click testnet)"), "Cross-chain deposit leg remains labeled SIMULATED");
      } finally {
        CONFIG.mode = "offline";
      }
    });

    describe("RPC Token Transfer Transaction Verification", () => {
      const originalFetch = globalThis.fetch;

      const createMockRpcResponse = ({
        status = { SuccessValue: "" },
        receiverId = "tusdc.settle-relayer.testnet",
        methodName = "ft_transfer",
        recipient = "settle-freelancer.testnet",
        amount = "150000000", // 150.00 tUSDC
        sender = CONFIG.bridgeSimulatorAccountId || "bridge.settle-relayer.testnet",
        memo = "inv_test_001",
        blockTimestampMs = 1793867143591
      }) => {
        return async (_url, options) => {
          const body = options?.body ? JSON.parse(options.body) : {};
          if (body.method === "block") {
            return {
              json: async () => ({
                jsonrpc: "2.0",
                result: {
                  header: {
                    timestamp: (BigInt(blockTimestampMs) * 1000000n).toString()
                  }
                }
              })
            };
          }

          return {
            json: async () => ({
              jsonrpc: "2.0",
              result: {
                status,
                transaction: {
                  signer_id: sender,
                  receiver_id: receiverId,
                  actions: [
                    {
                      FunctionCall: {
                        method_name: methodName,
                        args: Buffer.from(JSON.stringify({ receiver_id: recipient, amount, memo })).toString("base64")
                      }
                    }
                  ]
                },
                transaction_outcome: {
                  block_hash: "mock_block_hash_123"
                }
              }
            })
          };
        };
      };

      test("CONFIRMS valid transfer tx with matching recipient, amount, memo, and sender", async () => {
        CONFIG.mode = "testnet";
        globalThis.fetch = createMockRpcResponse({
          status: { SuccessValue: "" },
          recipient: "settle-freelancer.testnet",
          amount: "150000000",
          memo: "inv_test_001",
          sender: CONFIG.bridgeSimulatorAccountId,
          blockTimestampMs: 1793867143591
        });

        try {
          const res = await verifyNearTokenTransferTx({
            txHash: "real_valid_tx_hash",
            expectedSender: CONFIG.bridgeSimulatorAccountId,
            expectedReceiver: "settle-freelancer.testnet",
            expectedAmountCents: 15000,
            expectedInvoiceId: "inv_test_001",
            expectedTokenContract: "tusdc.settle-relayer.testnet",
            minTimestampMs: 1793867000000
          });

          assert.equal(res.verified, true);
          assert.equal(res.status, "ConfirmedOnRPC");
          assert.equal(res.recipient, "settle-freelancer.testnet");
          assert.equal(res.amountUnits, "150000000");
          assert.equal(res.memo, "inv_test_001");
        } finally {
          globalThis.fetch = originalFetch;
          CONFIG.mode = "offline";
        }
      });

      test("REJECTS when transaction failed on-chain", async () => {
        CONFIG.mode = "testnet";
        globalThis.fetch = createMockRpcResponse({
          status: { Failure: { ActionError: { index: 0, kind: "FunctionCallError" } } },
          recipient: "settle-freelancer.testnet",
          amount: "150000000"
        });

        try {
          await assert.rejects(
            async () => verifyNearTokenTransferTx({
              txHash: "failed_tx_hash",
              expectedSender: CONFIG.bridgeSimulatorAccountId,
              expectedReceiver: "settle-freelancer.testnet",
              expectedAmountCents: 15000,
              expectedTokenContract: "tusdc.settle-relayer.testnet"
            }),
            /RECEIPT_VERIFICATION_FAILED: Transaction failed_tx_hash failed on-chain/
          );
        } finally {
          globalThis.fetch = originalFetch;
          CONFIG.mode = "offline";
        }
      });

      test("REJECTS when token recipient does not match invoice freelancer", async () => {
        CONFIG.mode = "testnet";
        globalThis.fetch = createMockRpcResponse({
          status: { SuccessValue: "" },
          recipient: "wrong-attacker.testnet",
          amount: "150000000"
        });

        try {
          await assert.rejects(
            async () => verifyNearTokenTransferTx({
              txHash: "wrong_recipient_tx",
              expectedSender: CONFIG.bridgeSimulatorAccountId,
              expectedReceiver: "settle-freelancer.testnet",
              expectedAmountCents: 15000,
              expectedTokenContract: "tusdc.settle-relayer.testnet"
            }),
            /RECEIPT_VERIFICATION_FAILED: Receiver mismatch. Expected 'settle-freelancer.testnet', got 'wrong-attacker.testnet'/
          );
        } finally {
          globalThis.fetch = originalFetch;
          CONFIG.mode = "offline";
        }
      });

      test("REJECTS when transfer amount does not match invoice face value", async () => {
        CONFIG.mode = "testnet";
        globalThis.fetch = createMockRpcResponse({
          status: { SuccessValue: "" },
          recipient: "settle-freelancer.testnet",
          amount: "50000000" // Only $50.00 instead of $150.00
        });

        try {
          await assert.rejects(
            async () => verifyNearTokenTransferTx({
              txHash: "underpaid_tx_hash",
              expectedSender: CONFIG.bridgeSimulatorAccountId,
              expectedReceiver: "settle-freelancer.testnet",
              expectedAmountCents: 15000, // Expected $150.00
              expectedTokenContract: "tusdc.settle-relayer.testnet"
            }),
            /RECEIPT_VERIFICATION_FAILED: Amount mismatch/
          );
        } finally {
          globalThis.fetch = originalFetch;
          CONFIG.mode = "offline";
        }
      });

      test("REJECTS when ft_transfer memo does not match invoice ID", async () => {
        CONFIG.mode = "testnet";
        globalThis.fetch = createMockRpcResponse({
          status: { SuccessValue: "" },
          recipient: "settle-freelancer.testnet",
          amount: "150000000",
          memo: "wrong_invoice_memo_999"
        });

        try {
          await assert.rejects(
            async () => verifyNearTokenTransferTx({
              txHash: "memo_mismatch_tx_hash",
              expectedSender: CONFIG.bridgeSimulatorAccountId,
              expectedReceiver: "settle-freelancer.testnet",
              expectedAmountCents: 15000,
              expectedInvoiceId: "inv_legit_123",
              expectedTokenContract: "tusdc.settle-relayer.testnet"
            }),
            /RECEIPT_VERIFICATION_FAILED: Memo mismatch. Expected memo to equal invoice ID 'inv_legit_123', got 'wrong_invoice_memo_999'/
          );
        } finally {
          globalThis.fetch = originalFetch;
          CONFIG.mode = "offline";
        }
      });

      test("REJECTS when sender is not the configured bridge-simulator account", async () => {
        CONFIG.mode = "testnet";
        globalThis.fetch = createMockRpcResponse({
          status: { SuccessValue: "" },
          recipient: "settle-freelancer.testnet",
          amount: "150000000",
          sender: "rogue-sender.testnet"
        });

        try {
          await assert.rejects(
            async () => verifyNearTokenTransferTx({
              txHash: "wrong_sender_tx_hash",
              expectedSender: CONFIG.bridgeSimulatorAccountId,
              expectedReceiver: "settle-freelancer.testnet",
              expectedAmountCents: 15000,
              expectedTokenContract: "tusdc.settle-relayer.testnet"
            }),
            new RegExp(`RECEIPT_VERIFICATION_FAILED: Sender mismatch. Expected '${CONFIG.bridgeSimulatorAccountId}', got 'rogue-sender.testnet'`)
          );
        } finally {
          globalThis.fetch = originalFetch;
          CONFIG.mode = "offline";
        }
      });

      test("ALLOWS transfer slightly earlier than invoice within 60s tolerance, but REJECTS beyond tolerance", async () => {
        CONFIG.mode = "testnet";
        const invoiceCreatedAt = 1793867143591;

        // 1. Within 60s tolerance (e.g. 20 seconds earlier due to clock skew) -> ALLOWS
        globalThis.fetch = createMockRpcResponse({
          status: { SuccessValue: "" },
          recipient: "settle-freelancer.testnet",
          amount: "150000000",
          memo: "inv_test_tolerance",
          blockTimestampMs: invoiceCreatedAt - 20000 // 20s earlier
        });

        try {
          const res = await verifyNearTokenTransferTx({
            txHash: "clock_skew_tolerated_tx",
            expectedSender: CONFIG.bridgeSimulatorAccountId,
            expectedReceiver: "settle-freelancer.testnet",
            expectedAmountCents: 15000,
            expectedInvoiceId: "inv_test_tolerance",
            minTimestampMs: invoiceCreatedAt,
            expectedTokenContract: "tusdc.settle-relayer.testnet"
          });
          assert.equal(res.verified, true);
        } finally {
          globalThis.fetch = originalFetch;
          CONFIG.mode = "offline";
        }

        // 2. Beyond 60s tolerance (e.g. 10 minutes earlier) -> REJECTS
        CONFIG.mode = "testnet";
        globalThis.fetch = createMockRpcResponse({
          status: { SuccessValue: "" },
          recipient: "settle-freelancer.testnet",
          amount: "150000000",
          memo: "inv_test_tolerance",
          blockTimestampMs: invoiceCreatedAt - 600000 // 10 minutes earlier
        });

        try {
          await assert.rejects(
            async () => verifyNearTokenTransferTx({
              txHash: "old_block_tx_hash",
              expectedSender: CONFIG.bridgeSimulatorAccountId,
              expectedReceiver: "settle-freelancer.testnet",
              expectedAmountCents: 15000,
              expectedInvoiceId: "inv_test_tolerance",
              minTimestampMs: invoiceCreatedAt,
              expectedTokenContract: "tusdc.settle-relayer.testnet"
            }),
            /RECEIPT_VERIFICATION_FAILED: Transfer block timestamp .* is earlier than invoice creation timestamp .* with 60s tolerance/
          );
        } finally {
          globalThis.fetch = originalFetch;
          CONFIG.mode = "offline";
        }
      });

      test("REJECTS reuse of one receipt hash for two different invoices", async () => {
        const testDb = getDb(":memory:");
        const inv1 = createInvoice({
          freelancerId: "settle-freelancer.testnet",
          clientName: "Client A",
          amountUsd: 150,
          dueDate: "2026-12-01",
          db: testDb
        });
        const inv2 = createInvoice({
          freelancerId: "settle-freelancer.testnet",
          clientName: "Client B",
          amountUsd: 150,
          dueDate: "2026-12-01",
          db: testDb
        });

        const sharedReceipt = "shared_near_receipt_hash_999";

        // First settlement of inv1 with sharedReceipt succeeds
        const res1 = await reconcilePaymentStatus({
          invoiceId: inv1.id,
          newStatus: INVOICE_STATUS.PAID,
          nearReceiptHash: sharedReceipt,
          db: testDb
        });
        assert.equal(res1.invoice.status, "PAID");

        // Attempting to settle inv2 with the same receipt must be rejected
        await assert.rejects(
          async () => reconcilePaymentStatus({
            invoiceId: inv2.id,
            newStatus: INVOICE_STATUS.PAID,
            nearReceiptHash: sharedReceipt,
            db: testDb
          }),
          /RECEIPT_ALREADY_USED: Receipt hash 'shared_near_receipt_hash_999' is already bound to invoice/
        );
      });

      test("ENFORCES SQLite unique constraint on near_receipt_hash column", () => {
        const testDb = getDb(":memory:");
        testDb.prepare(`
          INSERT INTO invoices (id, freelancer_id, client_name, description, amount_usd, due_date, status, created_at, updated_at, near_receipt_hash)
          VALUES ('inv_db_1', 'f1.testnet', 'Client 1', 'Work', 100, '2026-12-01', 'PAID', 1000, 1000, 'unique_hash_123')
        `).run();

        // Inserting another row with the same near_receipt_hash must trigger UNIQUE constraint
        assert.throws(
          () => {
            testDb.prepare(`
              INSERT INTO invoices (id, freelancer_id, client_name, description, amount_usd, due_date, status, created_at, updated_at, near_receipt_hash)
              VALUES ('inv_db_2', 'f2.testnet', 'Client 2', 'Work', 200, '2026-12-01', 'PAID', 1000, 1000, 'unique_hash_123')
            `).run();
          },
          /UNIQUE constraint failed/
        );
      });
    });
  });
});
