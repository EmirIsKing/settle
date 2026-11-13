import { CONFIG } from "./config.js";

/**
 * 1Click Status Reader & Settlement Verifier Skeleton
 *
 * Verified Schema from OpenAPI / Upstream Specification:
 * status: "KNOWN_DEPOSIT_TX" | "PENDING_DEPOSIT" | "INCOMPLETE_DEPOSIT" | "PROCESSING" | "SUCCESS" | "REFUNDED" | "FAILED"
 * swapDetails: {
 *   amountIn: string,
 *   amountInFormatted: string,
 *   amountOut: string,
 *   amountOutFormatted: string,
 *   nearTxHashes: string[], // Array of strings (raw NEAR transaction hashes)
 *   destinationChainTxHashes: Array<{ hash: string, explorerUrl: string }>, // Objects with hash and explorerUrl
 *   originChainTxHashes: Array<{ hash: string, explorerUrl: string }>
 * }
 */

export async function read1ClickStatus(depositAddress) {
  const headers = {};
  if (CONFIG.oneClickApiKey) {
    headers["Authorization"] = `Bearer ${CONFIG.oneClickApiKey}`;
  }

  const res = await fetch(`${CONFIG.oneClickApiUrl}/status?depositAddress=${encodeURIComponent(depositAddress)}`, {
    headers
  });

  if (!res.ok) {
    throw new Error(`1Click status read failed (${res.status}): ${await res.text()}`);
  }

  return await res.json();
}

/**
 * Settlement Verifier Skeleton
 * Extracts transaction hash and verifies outcome against expectations.
 */
export function extractSettlementProof(statusResponse) {
  if (statusResponse.status !== "SUCCESS") {
    return {
      isSuccess: false,
      status: statusResponse.status,
      error: `Swap status is ${statusResponse.status}, not SUCCESS`
    };
  }

  const details = statusResponse.swapDetails || {};

  // Extract destination transaction hash:
  // Prefer destinationChainTxHashes[0].hash; fallback to nearTxHashes[0] (string)
  let destinationTxHash = null;
  if (Array.isArray(details.destinationChainTxHashes) && details.destinationChainTxHashes.length > 0) {
    destinationTxHash = details.destinationChainTxHashes[0].hash;
  } else if (Array.isArray(details.nearTxHashes) && details.nearTxHashes.length > 0) {
    destinationTxHash = typeof details.nearTxHashes[0] === "string" ? details.nearTxHashes[0] : details.nearTxHashes[0].hash;
  }

  if (!destinationTxHash) {
    return {
      isSuccess: false,
      status: "SUCCESS",
      error: "Missing destination transaction hash in swapDetails"
    };
  }

  return {
    isSuccess: true,
    status: "SUCCESS",
    destinationTxHash,
    amountIn: details.amountIn,
    amountInFormatted: details.amountInFormatted,
    amountOut: details.amountOut,
    amountOutFormatted: details.amountOutFormatted,
    originTxHash: details.originChainTxHashes?.[0]?.hash || null
  };
}

