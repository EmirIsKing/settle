import { NextResponse } from "next/server";
import { getInvoice, updateInvoiceDepositInfo } from "@/lib/invoices";
import { getOneClickQuote, SUPPORTED_PAYER_ASSETS } from "@/lib/oneclick";

export async function POST(request) {
  try {
    const { invoiceId, originAsset } = await request.json();
    const invoice = getInvoice(invoiceId);
    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    const matchedAsset = SUPPORTED_PAYER_ASSETS.find(a => a.assetId === originAsset) || SUPPORTED_PAYER_ASSETS[0];

    const quoteResponse = await getOneClickQuote({
      dry: false,
      originAsset: matchedAsset.assetId,
      amountUsd: invoice.amount_usd,
      freelancerNearAccount: invoice.freelancer_id,
      simulate: true
    });

    updateInvoiceDepositInfo(invoice.id, {
      depositAddress: quoteResponse.quote.depositAddress,
      correlationId: quoteResponse.correlationId,
      payerChain: matchedAsset.chain,
      payerAsset: matchedAsset.symbol
    });

    return NextResponse.json({
      success: true,
      quote: quoteResponse.quote,
      correlationId: quoteResponse.correlationId,
      asset: matchedAsset
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

