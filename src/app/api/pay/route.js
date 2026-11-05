import { NextResponse } from "next/server";
import { getInvoice } from "@/lib/invoices";
import { reconcilePaymentStatus, INVOICE_STATUS } from "@/lib/reconciliation";
import { CONFIG } from "@/lib/config";

export async function POST(request) {
  try {
    const { invoiceId, originChain = "Base", originAsset = "USDC" } = await request.json();
    const invoice = getInvoice(invoiceId);
    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    if (invoice.status === INVOICE_STATUS.PAID) {
      return NextResponse.json({
        success: true,
        alreadyPaid: true,
        invoice
      });
    }

    const originTxHash = `0x_origin_${Date.now().toString(16)}`;

    // Reconcile status idempotently with oracle attestation and token transfer verification
    const reconciliation = await reconcilePaymentStatus({
      invoiceId: invoice.id,
      newStatus: INVOICE_STATUS.PAID,
      nearReceiptHash: null, // Triggers executeBridgeTransfer + verifyNearUsdcReceipt
      correlationId: invoice.correlation_id || `corr_${Date.now()}`,
      depositAddress: invoice.deposit_address || `0x_deposit_${Date.now().toString(16)}`,
      payerChainTx: originTxHash,
      payerChain: originChain,
      payerAsset: originAsset
    });

    return NextResponse.json({
      success: true,
      attestedBy: reconciliation.attestedBy,
      oracleTxHash: reconciliation.oracleTxHash,
      nearReceiptHash: reconciliation.nearReceiptHash,
      mode: reconciliation.mode,
      invoice: reconciliation.invoice
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
