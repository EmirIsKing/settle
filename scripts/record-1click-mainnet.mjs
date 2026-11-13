import { writeFileSync, mkdirSync } from "fs";
import { resolve } from "path";

async function main() {
  console.log("=== 1CLICK MAINNET DRY QUOTE & STATUS VERIFICATION ===");
  
  const deadline = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  // Valid checksummed EVM address for client refund
  const refundTo = "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045";
  const recipient = "settle.near";
  const amountUsdcUnits = "10000000"; // 10 USDC (6 decimals)

  const quotePayload = {
    dry: true,
    originAsset: "nep141:base-0x833589fcd6edb6e08f4c7c32d4f71b54bda02913.omft.near",
    destinationAsset: "nep141:17208628f84f5d6ad33f0da3bbbeb27ffcb398eac501a31bd6ad2011e36133a1",
    amount: amountUsdcUnits,
    recipient: recipient,
    refundTo: refundTo,
    swapType: "EXACT_OUTPUT",
    slippageTolerance: 100, // 1%
    depositType: "ORIGIN_CHAIN",
    refundType: "ORIGIN_CHAIN",
    recipientType: "DESTINATION_CHAIN",
    deadline: deadline
  };

  const quoteUrl = "https://1click.chaindefuser.com/v0/quote";
  console.log(`POST ${quoteUrl} (dry: true) ...`);
  const quoteRes = await fetch(quoteUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(quotePayload)
  });

  const quoteData = await quoteRes.json();
  console.log(`Quote HTTP ${quoteRes.status}:`, JSON.stringify(quoteData, null, 2));

  // Save recorded real response
  mkdirSync("data", { recursive: true });
  writeFileSync("data/1click-dry-quote-mainnet-sample.json", JSON.stringify(quoteData, null, 2));

  // Now test GET /status
  const testDeposit = "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045";
  const statusUrl = `https://1click.chaindefuser.com/v0/status?depositAddress=${encodeURIComponent(testDeposit)}`;
  console.log(`\nGET ${statusUrl} ...`);
  const statusRes = await fetch(statusUrl);
  const statusData = await statusRes.json();
  console.log(`Status HTTP ${statusRes.status}:`, JSON.stringify(statusData, null, 2));
  writeFileSync("data/1click-status-sample.json", JSON.stringify(statusData, null, 2));

  console.log("\nDerived Verifier Fields from Real 1Click Specifications:");
  console.log("1. quote.amountIn:", quoteData.quote?.amountIn);
  console.log("2. quote.amountInFormatted:", quoteData.quote?.amountInFormatted);
  console.log("3. quoteRequest.originAsset:", quoteData.quoteRequest?.originAsset);
  console.log("4. quoteRequest.destinationAsset:", quoteData.quoteRequest?.destinationAsset);
  console.log("5. quoteRequest.recipient:", quoteData.quoteRequest?.recipient);
  console.log("6. quoteRequest.refundTo:", quoteData.quoteRequest?.refundTo);
  console.log("7. status terminal statuses: ['SUCCESS', 'FAILED', 'REFUNDED', 'INCOMPLETE_DEPOSIT']");
  console.log("8. destinationTxHash path: status.swapDetails.destinationChainTxHashes[0].hash");
}

main().catch(console.error);

