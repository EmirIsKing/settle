import { NextResponse } from "next/server";
import { getInvoice, updateInvoiceDepositInfo } from "@/lib/invoices";
import { getOneClickQuote, SUPPORTED_PAYER_ASSETS } from "@/lib/oneclick";

export async function POST(request) {
  try {
    const body = await request.json();
    const { invoiceId, originAsset, amountUsd, freelancerNearAccount } = body;
    
    let invoice = invoiceId ? getInvoice(invoiceId) : null;
    const targetAmount = invoice ? invoice.amount_usd : (amountUsd || 100);
    const targetFreelancer = invoice ? invoice.freelancer_id : (freelancerNearAccount || "settle-freelancer.testnet");

    const matchedAsset = SUPPORTED_PAYER_ASSETS.find(a => a.assetId === originAsset) || SUPPORTED_PAYER_ASSETS[0];

    const quoteResponse = await getOneClickQuote({
      dry: false,
      originAsset: matchedAsset.assetId,
      amountUsd: targetAmount,
      freelancerNearAccount: targetFreelancer,
      simulate: true
    });

    const depositAddress = quoteResponse?.quote?.depositAddress || `0x_mock_deposit_${Date.now().toString(16)}`;
    const correlationId = quoteResponse?.correlationId || `corr_${Date.now()}`;

    if (invoice) {
      updateInvoiceDepositInfo(invoice.id, {
        depositAddress,
        correlationId,
        payerChain: matchedAsset.chain,
        payerAsset: matchedAsset.symbol
      });
    }

    return NextResponse.json({
      success: true,
      quote: {
        ...quoteResponse.quote,
        depositAddress
      },
      correlationId,
      asset: matchedAsset
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
