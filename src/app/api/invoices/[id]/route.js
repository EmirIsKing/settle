import { NextResponse } from "next/server";
import { getInvoice } from "@/lib/invoices";
import { getExplorerUrl } from "@/lib/reconciliation";

export async function GET(request, { params }) {
  const { id } = await params;
  const invoice = getInvoice(id);
  if (!invoice) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  return NextResponse.json({
    invoice: {
      ...invoice,
      nearExplorerUrl: getExplorerUrl("near", invoice.near_tx_hash),
      originExplorerUrl: getExplorerUrl(invoice.payer_chain, invoice.payer_chain ? "sample" : null),
    }
  });
}

