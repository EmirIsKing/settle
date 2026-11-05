import { NextResponse } from "next/server";
import { getInvoice, updateInvoiceDepositInfo } from "@/lib/invoices";
import { getOneClickQuote, SUPPORTED_PAYER_ASSETS } from "@/lib/oneclick";
import { CONFIG } from "@/lib/config";

export async function POST(request) {
  try {
    const body = await request.json();
    const { invoiceId, originAsset, amountUsd, freelancerNearAccount, clientRefundAddress } = body;
    
    let invoice = invoiceId ? getInvoice(invoiceId) : null;
    const targetAmount = invoice ? invoice.amount_usd : (amountUsd || 100);
    const targetFreelancer = invoice ? invoice.freelancer_id : (freelancerNearAccount || CONFIG.freelancerAccountId);

    const matchedAsset = SUPPORTED_PAYER_ASSETS.find(a => a.assetId === originAsset) || SUPPORTED_PAYER_ASSETS[0];

    const shouldSimulate = body.simulate !== undefined ? Boolean(body.simulate) : (CONFIG.mode !== "production");

    if (!shouldSimulate && (!clientRefundAddress || clientRefundAddress.trim() === "" || clientRefundAddress === "0x0000000000000000000000000000000000000000")) {
      return NextResponse.json(
        { error: "Client refund address (refundTo) is required when quote is not simulated; zero or placeholder addresses are not permitted" },
        { status: 400 }
      );
    }

    const refundTo = clientRefundAddress || (shouldSimulate ? "0x_simulated_client_refund" : "");

    const quoteResponse = await getOneClickQuote({
      dry: false,
      originAsset: matchedAsset.assetId,
      amountUsd: targetAmount,
      freelancerNearAccount: targetFreelancer,
      refundTo,
      simulate: shouldSimulate
    });

    const depositAddress = quoteResponse?.quote?.depositAddress || `0x_simulated_deposit_${Date.now().toString(16)}`;
    const correlationId = quoteResponse?.correlationId || `corr_simulated_${Date.now()}`;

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
