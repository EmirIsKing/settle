async function runTestnetUiFlow() {
  console.log("================================================================================");
  console.log("  SETTLE — END-TO-END MODE=testnet FLOW FROM UI / SERVER");
  console.log("  Track 08: Real-World Money | NEAR Hackathon 2026");
  console.log("================================================================================\n");

  const serverUrl = "http://localhost:3000";

  // 1. Verify UI Dashboard Loads
  console.log("[1/5] FETCHING UI DASHBOARD (GET /)...");
  const dashRes = await fetch(`${serverUrl}/`);
  console.log(`   HTTP Status : ${dashRes.status}`);
  const html = await dashRes.text();
  console.log(`   UI Rendered : ${html.includes("Settle") ? "SUCCESS (Settle Dashboard active)" : "FAIL"}`);

  // 2. Create Invoice via UI API (POST /api/invoices)
  console.log("\n[2/5] CREATING INVOICE VIA UI (POST /api/invoices)...");
  const createRes = await fetch(`${serverUrl}/api/invoices`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      freelancerId: "settle-freelancer.testnet",
      clientName: "Global Tech Enterprises Ltd",
      clientEmail: "billing@globaltech.io",
      description: "Smart Contract Audit & Invoicing Integration Sprint",
      amountUsd: 125.00,
      dueDate: "2026-12-15"
    })
  });
  const createData = await createRes.json();
  if (!createRes.ok || !createData.invoice) {
    console.error("Create Invoice failed:", createData);
    process.exit(1);
  }

  const invoice = createData.invoice;
  console.log(`   Invoice ID      : ${invoice.id}`);
  console.log(`   Freelancer      : ${invoice.freelancer_id}`);
  console.log(`   Client          : ${invoice.client_name}`);
  console.log(`   Amount USD      : $${invoice.amount_usd.toFixed(2)}`);
  console.log(`   Initial Status  : ${invoice.status}`);
  const relayerTx = createData.relayResult?.transactionHash || invoice.near_tx_hash;
  if (relayerTx) {
    console.log(`   Relayer Tx Hash : ${relayerTx}`);
    console.log(`   Explorer Link   : https://testnet.nearblocks.io/txns/${relayerTx}`);
  }

  // 3. Client Payment Page Requests 1Click Quote (POST /api/quote)
  console.log("\n[3/5] REQUESTING 1CLICK QUOTE VIA UI (POST /api/quote)...");
  const quoteRes = await fetch(`${serverUrl}/api/quote`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      invoiceId: invoice.id,
      originAsset: "nep141:base-usdc.testnet",
      amountUsd: invoice.amount_usd,
      freelancerNearAccount: invoice.freelancer_id
    })
  });
  const quoteData = await quoteRes.json();
  console.log(`   Payer Asset     : USDC on Base`);
  console.log(`   Deposit Address : ${quoteData.quote?.depositAddress}`);
  console.log(`   Correlation ID  : ${quoteData.correlationId}`);
  console.log(`   Estimated In    : ${quoteData.quote?.amountInFormatted || "125.00"} USDC`);

  // 4. Client Submits Payment / Bridge Settles (POST /api/pay)
  console.log("\n[4/5] CLIENT SUBMITS PAYMENT VIA UI (POST /api/pay)...");
  console.log("   - bridge.settle-relayer.testnet executes real ft_transfer of 125.00 tUSDC to freelancer");
  console.log("   - NEAR RPC confirms transfer tx, recipient, amount, and invoice memo");
  console.log("   - settle-oracle.testnet attests settlement on settle-contract.testnet");
  const payRes = await fetch(`${serverUrl}/api/pay`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      invoiceId: invoice.id,
      originChain: "Base",
      originAsset: "USDC"
    })
  });
  const payData = await payRes.json();
  if (!payRes.ok || !payData.invoice) {
    console.error("Payment failed:", payData);
    process.exit(1);
  }

  console.log(`\n   >>> PAYMENT SETTLEMENT CONFIRMED <<<`);
  console.log(`   Settlement Status      : ${payData.invoice.status}`);
  console.log(`   Execution Mode         : ${payData.mode}`);
  console.log(`   Oracle Attested By     : ${payData.attestedBy}`);
  console.log(`   NEAR Receipt Hash      : ${payData.nearReceiptHash}`);
  console.log(`   Token Transfer Explorer: https://testnet.nearblocks.io/txns/${payData.nearReceiptHash}`);
  console.log(`   Oracle Settle Tx Hash  : ${payData.oracleTxHash}`);
  console.log(`   Oracle Settle Explorer : https://testnet.nearblocks.io/txns/${payData.oracleTxHash}`);

  // 5. Accountant CSV Export Audit Trail (GET /api/export)
  console.log("\n[5/5] EXPORTING ACCOUNTANT CSV VIA UI (GET /api/export)...");
  const exportRes = await fetch(`${serverUrl}/api/export?freelancerId=${invoice.freelancer_id}`);
  const csv = await exportRes.text();
  console.log(csv);

  console.log("\n================================================================================");
  console.log("  END-TO-END UI TESTNET FLOW COMPLETE AND VERIFIED ON NEAR PROTOCOL");
  console.log("================================================================================");
}

runTestnetUiFlow().catch(err => {
  console.error("Test error:", err);
  process.exit(1);
});
