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

  test("tracks deposit status and provides block explorer links", async () => {
    const depositAddress = "0x_mock_deposit_abc123";
    const status = await getDepositStatus(depositAddress);

    assert.equal(status.status, "SUCCESS");
    assert.ok(status.swapDetails.originChainTxHashes.length > 0);
    assert.ok(status.swapDetails.destinationChainTxHashes.length > 0);
    assert.ok(status.swapDetails.destinationChainTxHashes[0].explorerUrl.includes("nearblocks.io"));
  });
});

