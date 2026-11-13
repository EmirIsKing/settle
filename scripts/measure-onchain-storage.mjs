import { JsonRpcProvider } from "near-api-js";

async function measureStorage() {
  const provider = new JsonRpcProvider({ url: "https://rpc.testnet.near.org" });
  
  // 1. Query account metadata
  const account = await provider.query({
    request_type: "view_account",
    finality: "final",
    account_id: "settle-contract.testnet"
  });
  console.log("=== NEAR TESTNET CONTRACT ON-CHAIN STORAGE AUDIT ===");
  console.log("Total storage_usage:", account.storage_usage, "bytes (~" + (account.storage_usage / 1024).toFixed(1) + " KB)");
  console.log("Total account balance:", account.amount, "yoctoNEAR");

  // 2. Fetch actual invoice record
  const raw = await provider.query({
    request_type: "call_function",
    finality: "final",
    account_id: "settle-contract.testnet",
    method_name: "get_invoice",
    args_base64: Buffer.from(JSON.stringify({ id: "inv_1793908554081_f228b7" })).toString("base64")
  });
  const data = JSON.parse(Buffer.from(raw.result).toString("utf-8"));
  console.log("\nRetrieved On-Chain Invoice (inv_1793908554081_f228b7):");
  console.log(JSON.stringify(data, null, 2));

  // Compute exact Borsh serialized size in NEAR's state tree:
  // Key: b"i" + id (~28 bytes)
  // Payload:
  const idBytes = 4 + data.id.length;
  const freelancerBytes = 1 + data.freelancer_id.length;
  const amountBytes = 8;
  const descBytes = 4 + Buffer.byteLength(data.description);
  const isPaidBytes = 1;
  const receiptHashBytes = 1 + 4 + (data.near_receipt_hash?.length || 0);
  const corrIdBytes = 1 + 4 + (data.correlation_id?.length || 0);
  const depositAddrBytes = 1 + 4 + (data.deposit_address?.length || 0);
  const payerTxBytes = 1 + 4 + (data.payer_chain_tx?.length || 0);
  const payerChainBytes = 1 + 4 + (data.payer_chain?.length || 0);
  const settledAtBytes = 1 + 8;

  const borshPayload = idBytes + freelancerBytes + amountBytes + descBytes + isPaidBytes +
    receiptHashBytes + corrIdBytes + depositAddrBytes + payerTxBytes + payerChainBytes + settledAtBytes;
  const keyBytes = 1 + data.id.length; // prefix 'i' + key string

  // Used receipts index: prefix 'r' + receipt_hash -> invoice_id
  const receiptKeyBytes = 1 + (data.near_receipt_hash?.length || 0);
  const receiptValBytes = 4 + data.id.length;

  const totalRawStateBytes = keyBytes + borshPayload + receiptKeyBytes + receiptValBytes;
  // Trie node storage overhead per KV entry in NEAR trie is approx 64-80 bytes per entry (2 entries here: invoices + used_receipts)
  const totalStorageWithTrieOverhead = totalRawStateBytes + (2 * 72);

  console.log("\n--- Storage Cost Breakdown per Stored Invoice ---");
  console.log("Raw Borsh serialized record:", borshPayload, "bytes");
  console.log("Storage keys (invoices + used_receipts):", keyBytes + receiptKeyBytes, "bytes");
  console.log("Receipt deduplication index val:", receiptValBytes, "bytes");
  console.log("Total KV payload:", totalRawStateBytes, "bytes");
  console.log("Total storage in NEAR trie (with node overhead):", totalStorageWithTrieOverhead, "bytes");
  
  const nearCost = (totalStorageWithTrieOverhead * 0.00001).toFixed(6);
  console.log(`NEAR storage staking cost (1 NEAR / 100 KB): ${nearCost} NEAR (~$${(Number(nearCost) * 3.67).toFixed(4)} USD)`);
}

measureStorage().catch(console.error);

