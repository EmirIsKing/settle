import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { getOneClickQuote, getDepositStatus, SUPPORTED_PAYER_ASSETS, NEAR_USDC_ASSET_ID } from "../src/lib/oneclick.js";

describe("3b: NEAR Intents 1Click Quoting & Status Polling", () => {
  test("exports supported payer assets across multiple chains (Base, Arbitrum, Ethereum, Solana)", () => {
    assert.ok(SUPPORTED_PAYER_ASSETS.length >= 4);
    const chains = SUPPORTED_PAYER_ASSETS.map(a => a.chain);
    assert.ok(chains.includes("Base"));
    assert.ok(chains.includes("Arbitrum"));
    assert.ok(chains.includes("Solana"));
    assert.ok(chains.includes("Ethereum"));
  });

  test("generates preview quote (dry: true) with correct output units for target USD amount", async () => {
    const quote = await getOneClickQuote({
      dry: true,
      originAsset: SUPPORTED_PAYER_ASSETS[0].assetId, // Base USDC
      amountUsd: 150.0,
      freelancerNearAccount: "freelancer.testnet",
      simulate: true
    });

    assert.ok(quote.correlationId);
    assert.ok(quote.quote);
    assert.equal(quote.quote.amountOut, "150000000"); // 150 USDC in 6 decimals
    assert.equal(quote.quote.amountOutUsd, "150.00");
    assert.ok(quote.quote.depositAddress);
    assert.ok(quote.quote.deadline);
  });

  test("production validation: rejects missing or zero-placeholder refund address", async () => {
    // Mode offline defaults simulate, so explicitly test non-simulate path
    await assert.rejects(
      async () => {
        await getOneClickQuote({
          dry: true,
          originAsset: SUPPORTED_PAYER_ASSETS[0].assetId,
          amountUsd: 100.0,
          freelancerNearAccount: "freelancer.testnet",
          refundTo: "0x0000000000000000000000000000000000000000",
          simulate: false
        });
      },
      /zero or placeholder addresses are not permitted/i
    );

    await assert.rejects(
      async () => {
        await getOneClickQuote({
          dry: true,
          originAsset: SUPPORTED_PAYER_ASSETS[0].assetId,
          amountUsd: 100.0,
          freelancerNearAccount: "freelancer.testnet",
          refundTo: "",
          simulate: false
        });
      },
      /Client refund address \(refundTo\) is required/i
    );
  });

  test("production validation: rejects missing freelancer recipient account", async () => {
    await assert.rejects(
      async () => {
        await getOneClickQuote({
          dry: true,
          originAsset: SUPPORTED_PAYER_ASSETS[0].assetId,
          amountUsd: 100.0,
          freelancerNearAccount: "",
          refundTo: "0x742d35Cc6634C0532925a3b844Bc454e4438f44e",
          simulate: false
        });
      },
      /Freelancer recipient account is required/i
    );
  });

  test("tracks deposit status and provides block explorer links", async () => {
    const depositAddress = "0x_mock_deposit_abc123";
    const status = await getDepositStatus(depositAddress);

    assert.equal(status.status, "SUCCESS");
    assert.ok(status.swapDetails.originChainTxHashes.length > 0);
    assert.ok(status.swapDetails.destinationChainTxHashes.length > 0);
    assert.ok(status.swapDetails.destinationChainTxHashes[0].explorerUrl.includes("nearblocks.io"));
  });
});

