import { NextResponse } from "next/server";
import { exportAccountantCsv } from "@/lib/invoices";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const freelancerId = searchParams.get("freelancerId") || "emirs.testnet";
  const csv = exportAccountantCsv(freelancerId);

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="settle-ledger-${freelancerId}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

