async function testCleanDev() {
  console.log("=== Step 1: Loading Dashboard (GET http://localhost:3000/) ===");
  const dashRes = await fetch("http://localhost:3000/");
  console.log("Dashboard HTTP Status:", dashRes.status);
  const html = await dashRes.text();
  console.log("Dashboard HTML contains 'Settle':", html.includes("Settle"));
  console.log("Dashboard HTML size:", html.length, "bytes");

  console.log("\n=== Step 2: Creating Invoice (POST http://localhost:3000/api/invoices) ===");
  const createRes = await fetch("http://localhost:3000/api/invoices", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      freelancerId: "settle-freelancer.testnet",
      clientName: "Clean Clone Acme Corp",
      clientEmail: "billing@cleanclone.io",
      description: "Clean Clone E2E Verification",
      amountUsd: 150.00,
      dueDate: "2026-12-01"
    })
  });
  console.log("Create Invoice HTTP Status:", createRes.status);
  const createData = await createRes.json();
  const invoice = createData.invoice;
  console.log("Created Invoice ID:", invoice.id);
  console.log("Initial Status:", invoice.status);
  console.log("Face Value USD:", invoice.amount_usd);
  console.log("Client Name:", invoice.client_name);

  console.log("\n=== Step 3: Paying Invoice (POST http://localhost:3000/api/pay) ===");
  const payRes = await fetch("http://localhost:3000/api/pay", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      invoiceId: invoice.id,
      payerChain: "Base",
      payerAsset: "USDC"
    })
  });
  console.log("Payment HTTP Status:", payRes.status);
  const payData = await payRes.json();
  console.log("Updated Status:", payData.invoice.status);
  console.log("Settlement Receipt Hash:", payData.nearReceiptHash);
  console.log("Oracle Settle Tx Hash:", payData.oracleTxHash);
  console.log("Execution Mode:", payData.mode);

  console.log("\n=== Step 4: Exporting Accountant CSV (GET http://localhost:3000/api/export) ===");
  const exportRes = await fetch("http://localhost:3000/api/export?freelancerId=settle-freelancer.testnet");
  console.log("Export CSV HTTP Status:", exportRes.status);
  const csv = await exportRes.text();
  console.log("CSV includes Invoice ID (" + invoice.id + "):", csv.includes(invoice.id));
  console.log("CSV includes 'Clean Clone Acme Corp':", csv.includes("Clean Clone Acme Corp"));
  console.log("CSV includes 'PAID':", csv.includes("PAID"));
  console.log("\n--- Unabridged CSV Output ---");
  console.log(csv);
}

testCleanDev().catch(err => {
  console.error("Test execution failed:", err);
  process.exit(1);
});

