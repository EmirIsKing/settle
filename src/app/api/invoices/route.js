import { NextResponse } from "next/server";
import { createInvoice, listInvoices, updateInvoiceDepositInfo } from "@/lib/invoices";
import { CONFIG } from "@/lib/config";
import { relayDelegateAction } from "@/lib/relayer";
import { Near } from "near-kit";
import { getDb } from "@/lib/db";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const freelancerId = searchParams.get("freelancerId") || CONFIG.freelancerAccountId;
  const invoices = listInvoices(freelancerId);
  return NextResponse.json({ invoices });
}

export async function POST(request) {
  try {
    const body = await request.json();
    const freelancerId = body.freelancerId || CONFIG.freelancerAccountId;
    const amountUsd = parseFloat(body.amountUsd);

    const invoice = createInvoice({
      freelancerId,
      freelancerName: body.freelancerName || "Alex Chen Design Studio",
      clientName: body.clientName,
      clientEmail: body.clientEmail || "",
      description: body.description,
      amountUsd,
      dueDate: body.dueDate,
    });

    // In testnet mode with freelancer key, sign NEP-366 delegate action and relay
    let relayResult = null;
    if (CONFIG.mode === "testnet" && CONFIG.freelancerPrivateKey) {
      try {
        const freelancerNear = new Near({
          network: "testnet",
          privateKey: CONFIG.freelancerPrivateKey,
          defaultSignerId: freelancerId,
        });

        const { signedDelegateAction } = await freelancerNear
          .transaction(freelancerId)
          .functionCall(
            CONFIG.settleContractId,
            "record_invoice",
            {
              id: invoice.id,
              freelancer_id: freelancerId,
              amount_usd_cents: Math.round(amountUsd * 100),
              description: invoice.description,
            },
            { gas: "30 Tgas" }
          )
          .delegate({
            blockHeightOffset: 120,
          });

        relayResult = await relayDelegateAction({
          delegateAction: {
            senderId: freelancerId,
            receiverId: CONFIG.settleContractId,
            nonce: Date.now(),
            maxBlockHeight: 125000000,
            signature: "ed25519:freelancerSignature",
            signedDelegateAction,
            actions: [{ type: "FunctionCall", methodName: "record_invoice", deposit: "0", gas: 30 }]
          }
        });

        if (relayResult && relayResult.transactionHash) {
          const db = getDb();
          db.prepare("UPDATE invoices SET near_tx_hash = ? WHERE id = ?").run(relayResult.transactionHash, invoice.id);
          invoice.near_tx_hash = relayResult.transactionHash;
        }
      } catch (relayErr) {
        console.warn(`[Invoice NEP-366 Relay Notice] ${relayErr.message}`);
      }
    }

    return NextResponse.json({
      success: true,
      invoice,
      relayResult
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}

