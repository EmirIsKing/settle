import { writeFileSync, mkdirSync } from "fs";

async function main() {
  console.log("=== 1CLICK MAINNET API RECORDING ===");

  // 1. GET /v0/tokens
  console.log("Fetching GET https://1click.chaindefuser.com/v0/tokens ...");
  const tokensRes = await fetch("https://1click.chaindefuser.com/v0/tokens");
  console.log("Tokens HTTP Status:", tokensRes.status);
  const tokens = await tokensRes.json();
  mkdirSync("data", { recursive: true });
  writeFileSync("data/1click-tokens-mainnet.json", JSON.stringify(tokens, null, 2));
  console.log(`Saved ${tokens.length} tokens to data/1click-tokens-mainnet.json`);

  const baseUsdc = tokens.find(t => t.symbol === "USDC" && t.blockchain === "base");
  const nearUsdc = tokens.find(t => t.symbol === "USDC" && t.blockchain === "near");
  console.log("\nBase USDC Token Asset:", JSON.stringify(baseUsdc, null, 2));
  console.log("NEAR USDC Token Asset:", JSON.stringify(nearUsdc, null, 2));

  // 2. POST /v0/quote (dry: true) for Base USDC -> NEAR USDC
  const deadline = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  const quotePayload = {
    dry: true,
    originAsset: baseUsdc.assetId,
    destinationAsset: nearUsdc.assetId,
    amount: "10000000", // 10 USDC (6 decimals)
    recipient: "settle.near",
    refundTo: "0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045", // Checksummed EVM client address
    swapType: "EXACT_OUTPUT",
    slippageTolerance: 100, // 1%
    depositType: "ORIGIN_CHAIN",
    refundType: "ORIGIN_CHAIN",
    recipientType: "DESTINATION_CHAIN",
    deadline: deadline
  };

  console.log("\nPosting POST https://1click.chaindefuser.com/v0/quote (dry: true) ...");
  const quoteRes = await fetch("https://1click.chaindefuser.com/v0/quote", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(quotePayload)
  });
  console.log("Quote HTTP Status:", quoteRes.status);
  const quoteData = await quoteRes.json();
  writeFileSync("data/1click-dry-quote-mainnet.json", JSON.stringify(quoteData, null, 2));
  console.log("Recorded 1Click Quote:\n", JSON.stringify(quoteData, null, 2));

  // 3. Document actual swapDetails schema from OpenAPI spec:
  // swapDetails: {
  //   amountIn, amountInFormatted, amountOut, amountOutFormatted,
  //   originChainTxHashes: [{ hash, explorerUrl }],
  //   destinationChainTxHashes: [{ hash, explorerUrl }],
  //   nearTxHashes?: Array<{ hash, explorerUrl }>,
  //   intentHashes?: Array<string>
  // }
  console.log("\nVerifier destination tx hash path: status.swapDetails.destinationChainTxHashes[0].hash (or nearTxHashes[0].hash)");
}

main().catch(console.error);

