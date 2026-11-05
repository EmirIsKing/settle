"use client";

import { useState, useEffect, use } from "react";
import {
  CheckCircle2,
  Clock,
  ShieldCheck,
  ArrowRight,
  ExternalLink,
  Copy,
  Check,
  RefreshCw,
  AlertCircle,
  ChevronRight,
  ArrowLeft
} from "lucide-react";
import { SUPPORTED_PAYER_ASSETS } from "@/lib/assets";

export default function InvoiceDetailsPage({ params }) {
  const unwrappedParams = use(params);
  const invoiceId = unwrappedParams.id;

  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Tab State: "checkout" (client view - zero crypto jargon) or "audit" (accountant/bookkeeper view)
  const [activeTab, setActiveTab] = useState("checkout");

  // Payment Selection
  const [selectedAsset, setSelectedAsset] = useState(SUPPORTED_PAYER_ASSETS[0]);
  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [clientRefund, setClientRefund] = useState("");

  // Settlement execution state
  const [paying, setPaying] = useState(false);
  const [settlementStep, setSettlementStep] = useState("");

  const fetchInvoice = async () => {
    try {
      const res = await fetch(`/api/invoices/${invoiceId}`);
      if (!res.ok) throw new Error("Invoice not found");
      const data = await res.json();
      setInvoice(data.invoice);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchQuote = async (asset, refundAddr) => {
    setQuoteLoading(true);
    try {
      const res = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId,
          originAsset: asset.assetId,
          clientRefundAddress: refundAddr !== undefined ? refundAddr : clientRefund,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setQuote(data.quote);
      }
    } catch (err) {
      console.error("Quote fetch error", err);
    } finally {
      setQuoteLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoice();
  }, [invoiceId]);

  useEffect(() => {
    if (invoice && invoice.status !== "PAID") {
      fetchQuote(selectedAsset);
    }
  }, [invoice?.id, selectedAsset]);

  const handleAssetSelect = (asset) => {
    setSelectedAsset(asset);
    fetchQuote(asset);
  };

  const handleSimulatePayment = async () => {
    setPaying(true);
    try {
      setSettlementStep("Simulating cross-chain deposit...");
      await new Promise((r) => setTimeout(r, 600));

      setSettlementStep("Verifying token transfer on NEAR...");
      await new Promise((r) => setTimeout(r, 600));

      setSettlementStep("Recording settlement on-chain...");
      const res = await fetch("/api/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId,
          originChain: selectedAsset.chain,
          originAsset: selectedAsset.symbol,
        }),
      });
      const data = await res.json();

      if (data.success) {
        setSettlementStep("Payment settled successfully!");
        await new Promise((r) => setTimeout(r, 500));
        await fetchInvoice();
      } else {
        alert("Payment error: " + data.error);
      }
    } catch (err) {
      alert("Execution error: " + err.message);
    } finally {
      setPaying(false);
      setSettlementStep("");
    }
  };

  const copyDeposit = () => {
    if (quote?.depositAddress) {
      navigator.clipboard.writeText(quote.depositAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-zinc-400 text-sm">
        <RefreshCw className="w-6 h-6 animate-spin text-emerald-400" />
        <span>Loading invoice data...</span>
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 bg-[#11131A] rounded-2xl border border-red-500/20 text-center space-y-4 shadow-xl">
        <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto text-red-400">
          <AlertCircle className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-white font-bold text-base">Invoice Not Found</h2>
          <p className="text-xs text-zinc-400 mt-1">{error || "The requested invoice reference does not exist."}</p>
        </div>
        <a
          href="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-white text-xs font-semibold border border-white/10 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to Dashboard</span>
        </a>
      </div>
    );
  }

  const isPaid = invoice.status === "PAID";
  const isRealNear = isPaid && invoice.near_tx_hash && !invoice.near_tx_hash.startsWith("sim_");
  const paidDateFormatted = invoice.settled_at
    ? new Date(invoice.settled_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : invoice.updated_at
    ? new Date(invoice.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "today";

  const explorerReceiptHash = invoice.near_tx_hash || invoice.near_receipt_hash;
  const payerChainName = invoice.payer_chain || selectedAsset.chain || "Base";

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Breadcrumb & View Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <a
          href="/"
          className="text-xs font-medium text-zinc-400 hover:text-white transition inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Invoices</span>
        </a>

        {/* View Switcher: Client View vs Accountant Audit View */}
        <div className="flex items-center bg-black/40 p-1 rounded-xl border border-white/[0.06] w-fit">
          <button
            onClick={() => setActiveTab("checkout")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              activeTab === "checkout"
                ? "bg-white/10 text-white shadow-sm"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Invoice View
          </button>
          <button
            onClick={() => setActiveTab("audit")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              activeTab === "audit"
                ? "bg-emerald-500/20 text-emerald-300 shadow-sm"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Accountant / Audit Trail
          </button>
        </div>
      </div>

      {/* Main Invoice Card */}
      <div className="bg-[#11131A] rounded-2xl border border-white/[0.08] shadow-2xl overflow-hidden">
        {/* Status Header Strip */}
        <div
          className={`px-6 sm:px-8 py-4 border-b flex flex-wrap items-center justify-between gap-4 ${
            isPaid
              ? "bg-emerald-500/[0.06] border-emerald-500/20"
              : "bg-white/[0.02] border-white/[0.06]"
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Invoice Status
            </span>
            {isPaid ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Paid on {paidDateFormatted}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                <span>Awaiting payment</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-4 text-xs">
            <span className="text-zinc-400">
              Invoice <code className="font-mono text-zinc-300 font-semibold">{invoice.id}</code>
            </span>
            <span className="text-zinc-600">•</span>
            <span className="text-zinc-400">
              Due: <span className="font-semibold text-white">{invoice.due_date}</span>
            </span>
          </div>
        </div>

        {/* Invoice Body */}
        <div className="p-6 sm:p-8 space-y-8">
          {/* Metadata Section: Billed To & Payee */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-6 border-b border-white/[0.06]">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Billed To
              </span>
              <h2 className="text-xl font-bold text-white mt-1 tracking-tight">
                {invoice.client_name}
              </h2>
              {invoice.client_email && (
                <p className="text-xs text-zinc-400 mt-0.5">{invoice.client_email}</p>
              )}
            </div>

            <div className="sm:text-right">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Payee
              </span>
              <p className="text-base font-bold text-white mt-1">
                {invoice.freelancer_name || invoice.freelancer_id}
              </p>
              <p className="text-xs text-zinc-400 font-mono mt-0.5">
                {invoice.freelancer_id}
              </p>
            </div>
          </div>

          {/* Description of Work */}
          <div className="space-y-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Description
            </span>
            <div className="bg-black/25 rounded-xl p-4 border border-white/[0.06] flex items-center justify-between">
              <div className="space-y-1">
                <p className="font-semibold text-white text-sm">{invoice.description}</p>
                <p className="text-xs text-zinc-400">Professional Services & Deliverables</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-white">${invoice.amount_usd.toFixed(2)}</p>
                <p className="text-[11px] text-zinc-400">USD</p>
              </div>
            </div>
          </div>

          {/* Subtotal & Total */}
          <div className="flex items-center justify-between pt-2 border-t border-white/[0.06]">
            <div>
              <span className="text-xs text-zinc-400">Total Due</span>
              <p className="text-[11px] text-zinc-500">Processing fee: $0.00</p>
            </div>
            <div className="text-right">
              <span className="text-3xl font-extrabold text-white tracking-tight">
                ${invoice.amount_usd.toFixed(2)}
              </span>
              <span className="ml-1 text-xs font-semibold text-zinc-400 uppercase">USD</span>
            </div>
          </div>

          {/* TAB 1: CLIENT-FACING INVOICE VIEW (ZERO CRYPTO JARGON) */}
          {activeTab === "checkout" && (
            <div className="pt-4 space-y-6">
              {isPaid ? (
                /* Payment Confirmed Card */
                <div className="p-6 bg-emerald-500/[0.08] rounded-2xl border border-emerald-500/20 space-y-4">
                  <div className="flex items-center gap-2.5 text-emerald-400 font-bold text-base">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    <span>Payment Confirmed & Settled</span>
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    Simulated {payerChainName} payment; real tUSDC transfer recorded on NEAR testnet. The contractor received tUSDC without paying any transaction gas fees.
                  </p>

                  <div className="pt-2 flex flex-wrap gap-3 text-xs">
                    {explorerReceiptHash && !explorerReceiptHash.startsWith("sim_") && (
                      <a
                        href={`https://testnet.nearblocks.io/txns/${explorerReceiptHash}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 transition shadow-sm font-semibold"
                      >
                        <span>View Transaction Receipt</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      onClick={() => setActiveTab("audit")}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-zinc-300 border border-white/10 transition font-medium"
                    >
                      <span>View Audit Trail</span>
                      <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
                    </button>
                  </div>
                </div>
              ) : (
                /* Client Payment Options (Unpaid) */
                <div className="space-y-6">
                  <div>
                    <h3 className="text-base font-bold text-white tracking-tight">
                      Select Payment Option
                    </h3>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Choose your preferred network. The contractor receives USD-equivalent stablecoins automatically.
                    </p>
                  </div>

                  {/* Asset Options Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {SUPPORTED_PAYER_ASSETS.map((asset) => {
                      const isSelected = selectedAsset.assetId === asset.assetId;
                      return (
                        <button
                          key={asset.assetId}
                          onClick={() => handleAssetSelect(asset)}
                          className={`p-3.5 rounded-xl text-left border transition relative ${
                            isSelected
                              ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30"
                              : "border-white/[0.08] hover:border-white/20 bg-black/25"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-white">{asset.chain}</span>
                            {isSelected && (
                              <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
                            )}
                          </div>
                          <p className="text-sm font-semibold text-emerald-400 mt-1">{asset.symbol}</p>
                          <p className="text-[10px] text-zinc-400 mt-0.5">{asset.name.split(" on ")[0]}</p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Quote Breakdown & Payment Action */}
                  {quoteLoading ? (
                    <div className="p-8 bg-black/25 rounded-xl border border-white/[0.06] text-center text-xs text-zinc-400 flex items-center justify-center gap-2">
                      <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
                      <span>Loading current exchange rate...</span>
                    </div>
                  ) : quote ? (
                    <div className="bg-black/30 rounded-xl p-5 border border-white/[0.08] space-y-4">
                      {/* Quote Breakdown */}
                      <div className="space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-zinc-400">Amount to send:</span>
                          <span className="font-bold text-white font-mono text-sm">
                            {quote.amountInFormatted} {selectedAsset.symbol}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-zinc-400">Payee receives:</span>
                          <span className="font-bold text-emerald-400 font-mono text-sm">
                            ${invoice.amount_usd.toFixed(2)} USD
                          </span>
                        </div>
                      </div>

                      {/* Optional Client Refund Address input */}
                      <div className="pt-3 border-t border-white/[0.06] space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                            Your Refund Address ({selectedAsset.chain})
                          </label>
                          <span className="text-[10px] text-zinc-500 font-medium">Optional in demo</span>
                        </div>
                        <input
                          type="text"
                          placeholder={selectedAsset.chain === "Solana" ? "e.g. Solana wallet address" : "e.g. 0x... (Your EVM address for return of funds)"}
                          value={clientRefund}
                          onChange={(e) => {
                            setClientRefund(e.target.value);
                            fetchQuote(selectedAsset, e.target.value);
                          }}
                          className="w-full bg-white/[0.04] px-3.5 py-2 text-xs font-mono border border-white/10 rounded-lg text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-emerald-500/50"
                        />
                        <p className="text-[10px] text-zinc-500">
                          1Click routes funds back to this address if network slippage exceeds tolerance.
                        </p>
                      </div>

                      {/* Deposit address */}
                      {quote.depositAddress && (
                        <div className="pt-2 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                              Deposit Address ({selectedAsset.chain})
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-400 font-sans font-medium whitespace-nowrap">
                              SIMULATED
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              readOnly
                              value={quote.depositAddress}
                              className="w-full bg-white/[0.04] px-3.5 py-2 text-xs font-mono border border-white/10 rounded-lg text-zinc-300 select-all focus:outline-none"
                            />
                            <button
                              onClick={copyDeposit}
                              className="shrink-0 px-3 py-2 bg-white/[0.06] hover:bg-white/10 border border-white/10 rounded-lg text-xs font-medium text-white transition flex items-center gap-1"
                            >
                              {copied ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                                  <span className="text-emerald-400">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5 text-zinc-400" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Submit / Pay Button */}
                      <div className="pt-2">
                        <button
                          onClick={handleSimulatePayment}
                          disabled={paying}
                          className="w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-emerald-600/50 text-zinc-950 font-bold text-sm transition shadow-lg shadow-emerald-500/10 flex items-center justify-center gap-2"
                        >
                          {paying ? (
                            <>
                              <RefreshCw className="w-4 h-4 animate-spin text-zinc-950" />
                              <span>{settlementStep || "Processing Payment..."}</span>
                            </>
                          ) : (
                            <>
                              <span>Pay Invoice (${invoice.amount_usd.toFixed(2)} USD)</span>
                              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                            </>
                          )}
                        </button>
                      </div>

                      {/* Small, honest note when cross-chain leg is simulated */}
                      <p className="text-[11px] text-zinc-500 text-center pt-1">
                        Note: Cross-chain deposit is simulated for testnet demonstration; payment settlement is recorded on NEAR testnet.
                      </p>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ACCOUNTANT / AUDIT TRAIL TAB */}
          {activeTab === "audit" && (
            <div className="pt-4 space-y-6">
              {/* Header */}
              <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
                <div>
                  <h3 className="text-base font-bold text-white tracking-tight">
                    Accountant & Audit Ledger
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Immutable verification records and transaction hashes for bookkeeping.
                  </p>
                </div>
                <a
                  href={`/api/export?freelancerId=${invoice.freelancer_id}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-xs font-semibold text-zinc-200 border border-white/10 transition"
                >
                  <span>Download Ledger CSV</span>
                </a>
              </div>

              {/* 4-Step Settlement Lifecycle (Moved to Audit Tab) */}
              <div className="p-5 rounded-xl border border-white/[0.08] bg-black/30 space-y-3">
                <p className="text-[10px] uppercase font-semibold text-zinc-400 tracking-wider">
                  Settlement Lifecycle
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  {/* Step 1 */}
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center text-xs font-bold shrink-0">
                      ✓
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-white">Terms signed</p>
                      <span className="text-[10px] text-emerald-400/80 font-medium">REAL (Tamper-Proof)</span>
                    </div>
                  </div>

                  {/* Step 2 */}
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 border ${
                        isPaid
                          ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-400"
                          : "bg-white/[0.04] border-white/10 text-zinc-400"
                      }`}
                    >
                      {isPaid ? "✓" : "2"}
                    </div>
                    <div>
                      <p className={`text-xs font-semibold ${isPaid ? "text-white" : "text-zinc-400"}`}>
                        Payment received
                      </p>
                      <span className="text-[10px] text-amber-400/90 font-medium">SIMULATED (1Click)</span>
                    </div>
                  </div>

                  {/* Step 3 */}
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 border ${
                        isPaid
                          ? isRealNear
                            ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-400"
                            : "bg-amber-500/20 border-amber-500/40 text-amber-400"
                          : "bg-white/[0.04] border-white/10 text-zinc-400"
                      }`}
                    >
                      {isPaid ? "✓" : "3"}
                    </div>
                    <div>
                      <p className={`text-xs font-semibold ${isPaid ? "text-white" : "text-zinc-400"}`}>
                        Verified on NEAR
                      </p>
                      <span className={`text-[10px] font-medium ${isRealNear ? "text-emerald-400/80" : "text-amber-400/80"}`}>
                        {isRealNear ? "REAL (RPC Check)" : "SIMULATED (offline mode)"}
                      </span>
                    </div>
                  </div>

                  {/* Step 4 */}
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 border ${
                        isPaid
                          ? isRealNear
                            ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-400"
                            : "bg-amber-500/20 border-amber-500/40 text-amber-400"
                          : "bg-white/[0.04] border-white/10 text-zinc-400"
                      }`}
                    >
                      {isPaid ? "✓" : "4"}
                    </div>
                    <div>
                      <p className={`text-xs font-semibold ${isPaid ? "text-white" : "text-zinc-400"}`}>
                        Recorded on-chain
                      </p>
                      <span className={`text-[10px] font-medium ${isRealNear ? "text-emerald-400/80" : "text-amber-400/80"}`}>
                        {isRealNear ? "REAL (NEAR Testnet)" : "SIMULATED (offline mode)"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Technical Audit Table */}
              <div className="bg-black/30 rounded-xl border border-white/[0.08] overflow-hidden text-xs">
                <table className="w-full text-left">
                  <tbody className="divide-y divide-white/[0.04]">
                    <tr>
                      <td className="px-5 py-3 text-zinc-400 font-medium w-48">Registry Contract</td>
                      <td className="px-5 py-3 font-mono text-zinc-200">
                        <a
                          href="https://testnet.nearblocks.io/address/settle-contract.testnet"
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-emerald-400 transition inline-flex items-center gap-1"
                        >
                          <span>settle-contract.testnet</span>
                          <ExternalLink className="w-3 h-3 text-zinc-500" />
                        </a>
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 text-zinc-400 font-medium">Terms Signing (Freelancer)</td>
                      <td className="px-5 py-3 text-zinc-200">
                        <div className="flex flex-col gap-1">
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium w-fit">
                            NEP-366 Delegate Action (Tamper-Proof)
                          </span>
                          <span className="text-[11px] text-amber-400/90">
                            Demo notice: Signed using server-assisted testnet key; browser-held key in production.
                          </span>
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 text-zinc-400 font-medium">Token Contract (tUSDC)</td>
                      <td className="px-5 py-3 font-mono text-zinc-200">
                        <a
                          href="https://testnet.nearblocks.io/address/tusdc.settle-relayer.testnet"
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-emerald-400 transition inline-flex items-center gap-1"
                        >
                          <span>tusdc.settle-relayer.testnet</span>
                          <ExternalLink className="w-3 h-3 text-zinc-500" />
                        </a>
                        <span className="ml-2 text-emerald-400 font-sans text-[11px]">(6 Decimals, Exact Cents)</span>
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 text-zinc-400 font-medium">Gas Sponsorship Relayer</td>
                      <td className="px-5 py-3 font-mono text-zinc-200">
                        <a
                          href="https://testnet.nearblocks.io/address/settle-relayer.testnet"
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-emerald-400 transition inline-flex items-center gap-1"
                        >
                          <span>settle-relayer.testnet</span>
                          <ExternalLink className="w-3 h-3 text-zinc-500" />
                        </a>
                        <span className="ml-2 text-zinc-500 font-sans text-[11px]">(Key 1: Gas Relayer)</span>
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 text-zinc-400 font-medium">Settlement Oracle</td>
                      <td className="px-5 py-3 font-mono text-zinc-200">
                        <a
                          href="https://testnet.nearblocks.io/address/settle-oracle.testnet"
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-emerald-400 transition inline-flex items-center gap-1"
                        >
                          <span>settle-oracle.testnet</span>
                          <ExternalLink className="w-3 h-3 text-zinc-500" />
                        </a>
                        <span className="ml-2 text-zinc-500 font-sans text-[11px]">(Key 2: Settlement Oracle)</span>
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 text-zinc-400 font-medium">NEAR Settlement Tx Hash</td>
                      <td className="px-5 py-3 font-mono text-zinc-200">
                        {invoice.near_tx_hash ? (
                          isRealNear ? (
                            <a
                              href={`https://testnet.nearblocks.io/txns/${invoice.near_tx_hash}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-emerald-400 hover:underline inline-flex items-center gap-1"
                            >
                              <span>{invoice.near_tx_hash}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : (
                            <span className="text-amber-300 inline-flex items-center gap-2">
                              <span>{invoice.near_tx_hash}</span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-400 font-sans font-medium">
                                SIMULATED (offline mode)
                              </span>
                            </span>
                          )
                        ) : (
                          <span className="text-zinc-500">Pending settlement</span>
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 text-zinc-400 font-medium">Cross-Chain Leg</td>
                      <td className="px-5 py-3 text-zinc-200">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] bg-amber-500/10 text-amber-300 border border-amber-500/20">
                          {isRealNear ? "SIMULATED (No 1Click testnet market makers)" : "SIMULATED (offline mode)"}
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 text-zinc-400 font-medium">Cross-Chain Deposit Address</td>
                      <td className="px-5 py-3 font-mono text-zinc-200">
                        <div className="flex items-center gap-2">
                          <span className="truncate max-w-xs">{invoice.deposit_address || quote?.depositAddress || "0x_simulated_deposit"}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-400 font-sans font-medium whitespace-nowrap">
                            SIMULATED
                          </span>
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 text-zinc-400 font-medium">Payer Chain / Asset</td>
                      <td className="px-5 py-3 text-zinc-200">
                        {invoice.payer_chain ? `${invoice.payer_chain} (${invoice.payer_asset || "USDC"})` : "Base (USDC)"}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 text-zinc-400 font-medium">Correlation ID</td>
                      <td className="px-5 py-3 font-mono text-zinc-300">
                        <div className="flex items-center gap-2">
                          <span>{invoice.correlation_id || quote?.correlationId || "corr_simulated_testnet"}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-400 font-sans font-medium whitespace-nowrap">
                            SIMULATED
                          </span>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
