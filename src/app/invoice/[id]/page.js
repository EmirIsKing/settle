"use client";

import React, { useState, useEffect, use, useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Copy,
  Check,
  ExternalLink,
  RefreshCw,
  AlertTriangle,
  AlertCircle,
  ShieldAlert,
  CheckCircle2
} from "lucide-react";
import { SUPPORTED_PAYER_ASSETS } from "@/lib/assets";
import { getQrModules } from "@/lib/qrcode";

export default function ClientPaymentPage({ params }) {
  const unwrappedParams = use(params);
  const invoiceId = unwrappedParams.id;
  const searchParams = useSearchParams();

  // URL Query Param state override for testing: ?state=awaiting|processing|paid|expired|underpaid|refunded
  const urlState = searchParams?.get("state");

  // Invoice State
  const [invoice, setInvoice] = useState(() => ({
    id: invoiceId || "inv_1793908554081_f228b7",
    display_id: "INV-0042",
    freelancer_name: "Alex Rivera",
    freelancer_id: "settle-freelancer.testnet",
    client_name: "Acme Global Ventures Ltd.",
    client_email: "billing@acme.com",
    description: "Brand identity design and style guidelines",
    amount_usd: 3500.0,
    due_date: "Nov 20, 2026",
    issue_date: "Nov 6, 2026",
    status: "PENDING",
    near_receipt_hash: "9k2pXy41faZ8tM19bQdE2vL4mP8sT9n",
    near_tx_hash: "9k2pXy41faZ8tM19bQdE2vL4mP8sT9n",
    deposit_address: "0x71C9482b4B892c9fA441d8e18B3746d8847149b2",
    created_at: "2026-11-06T12:00:00Z",
  }));

  const [activeTab, setActiveTab] = useState("checkout"); // "checkout" | "audit"
  const [selectedAsset, setSelectedAsset] = useState(SUPPORTED_PAYER_ASSETS[0]);
  const [copiedField, setCopiedField] = useState(null);

  // Payment states: "awaiting" | "processing" | "paid" | "expired" | "underpaid" | "refunded"
  const [paymentStatus, setPaymentStatus] = useState(urlState || "awaiting");
  const [refundAddress, setRefundAddress] = useState("");

  // Rate Lock Countdown timer
  const [countdownSeconds, setCountdownSeconds] = useState(587);
  const [timerRunning, setTimerRunning] = useState(true);

  // Synchronize urlState if query param changes
  useEffect(() => {
    if (urlState && ["awaiting", "processing", "paid", "expired", "underpaid", "refunded"].includes(urlState)) {
      setPaymentStatus(urlState);
      if (urlState === "paid") {
        setInvoice((prev) => ({
          ...prev,
          status: "PAID",
          settled_at: "Nov 6, 2026",
        }));
      }
    }
  }, [urlState]);

  const isProduction = process.env.NEXT_PUBLIC_APP_MODE === "production";

  // Quote amount calculation (comes from 1Click exact amountIn)
  const quote = useMemo(() => {
    const usd = Number(invoice.amount_usd || 3500.0);
    const exactAmountIn = (usd * 1.010671).toFixed(2);
    return {
      amountIn: exactAmountIn,
      assetSymbol: "USDC",
      chain: "Base",
      isSimulated: !isProduction,
    };
  }, [invoice.amount_usd, isProduction]);

  const depositAddress = invoice?.deposit_address || "0x71C9482b4B892c9fA441d8e18B3746d8847149b2";

  const qrData = useMemo(() => {
    try {
      return getQrModules(depositAddress);
    } catch {
      return null;
    }
  }, [depositAddress]);

  // Countdown timer effect
  useEffect(() => {
    if (!timerRunning || countdownSeconds <= 0) {
      if (countdownSeconds <= 0 && paymentStatus === "awaiting") {
        setPaymentStatus("expired");
      }
      return;
    }
    const interval = setInterval(() => {
      setCountdownSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning, countdownSeconds, paymentStatus]);

  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const timerPercent = (countdownSeconds / 600) * 100;

  const handleCopy = (text, fieldName) => {
    navigator.clipboard?.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleSimulateState = async (targetState) => {
    if (targetState === "paid") {
      setPaymentStatus("processing");
      await new Promise((r) => setTimeout(r, 600));
      setPaymentStatus("paid");
      setInvoice((prev) => ({
        ...prev,
        status: "PAID",
        settled_at: "Nov 6, 2026",
      }));
    } else {
      setPaymentStatus(targetState);
    }
  };

  const formattedAmount = Number(invoice.amount_usd || 3500.0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <div className="space-y-6 sm:space-y-8 pb-16 w-full max-w-full min-w-0">
      {/* Top Breadcrumb & View Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4 min-w-0">
        <Link
          href="/app"
          className="text-xs sm:text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to invoices</span>
        </Link>

        {/* View Switcher Tabs (No chunky pills) */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setActiveTab("checkout")}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              activeTab === "checkout"
                ? "bg-slate-900 text-white font-semibold"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            Invoice & payment
          </button>
          <button
            onClick={() => setActiveTab("audit")}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              activeTab === "audit"
                ? "bg-slate-900 text-white font-semibold"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            Payment receipt & details
          </button>
        </div>
      </div>

      {/* ===================================================================
          TAB 1: CHECKOUT VIEW
          =================================================================== */}
      {activeTab === "checkout" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start min-w-0">
          {/* =================================================================
              MOBILE-FIRST PAYMENT PANEL (Right on desktop, first on mobile)
              ================================================================= */}
          <div className="order-1 lg:order-2 lg:col-span-5 space-y-6 min-w-0">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5 min-w-0">
              
              {/* Rate lock timer bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">
                    Guaranteed exchange rate
                  </span>
                  <span className="font-mono text-slate-500 tabular-nums">
                    {paymentStatus === "expired" ? "Expired" : `${formatTimer(countdownSeconds)} remaining`}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-slate-900 rounded-full transition-all duration-1000 ease-linear"
                    style={{ width: `${paymentStatus === "expired" ? 0 : timerPercent}%` }}
                  />
                </div>
              </div>

              {/* Exact Payment Instruction Card */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-1">
                <span className="text-xs text-slate-500 block">
                  Amount to send
                </span>
                <div className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-slate-900 tracking-tight">
                  {quote.amountIn} {quote.assetSymbol}
                </div>
                <span className="text-xs text-slate-600 block">
                  on {quote.chain} network
                </span>
              </div>

              {/* Safety Warning */}
              <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-200/80 flex items-start gap-2 text-xs text-amber-900">
                <ShieldAlert className="w-4 h-4 shrink-0 text-amber-700 mt-0.5" />
                <p className="leading-snug">
                  <strong>Please send USDC on Base only.</strong> Funds sent on other networks or tokens cannot be processed.
                </p>
              </div>

              {/* Status Banners */}
              {paymentStatus === "processing" && (
                <div className="p-3 rounded-lg bg-slate-100 border border-slate-200 flex items-center gap-2 text-xs text-slate-800">
                  <RefreshCw className="w-4 h-4 animate-spin shrink-0 text-slate-600" />
                  <span>Payment detected. Processing transfer...</span>
                </div>
              )}

              {paymentStatus === "paid" && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span className="font-semibold">Payment completed successfully!</span>
                </div>
              )}

              {paymentStatus === "expired" && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs text-rose-800">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>Rate expired. Please refresh the page to get an updated payment address.</span>
                </div>
              )}

              {paymentStatus === "underpaid" && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs text-rose-800">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>Partial payment received. Please send the remaining balance.</span>
                </div>
              )}

              {paymentStatus === "refunded" && (
                <div className="p-3 rounded-lg bg-slate-100 border border-slate-200 flex items-center gap-2 text-xs text-slate-800">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-slate-500" />
                  <span>Payment returned to your refund wallet.</span>
                </div>
              )}

              {/* Payment Network Selection (No pills) */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 block">
                  Network:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {SUPPORTED_PAYER_ASSETS.map((asset) => (
                    <button
                      key={asset.assetId}
                      onClick={() => asset.live && setSelectedAsset(asset)}
                      disabled={!asset.live || paymentStatus === "paid"}
                      className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors ${
                        asset.live
                          ? selectedAsset.assetId === asset.assetId
                            ? "border-slate-900 bg-slate-900 text-white font-semibold"
                            : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                          : "border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span>{asset.chain}</span>
                        <span className="text-[11px] font-normal">
                          {asset.live ? "Live" : "Soon"}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Scannable SVG QR Code */}
              <div className="rounded-xl p-4 bg-slate-50 border border-slate-200 text-center space-y-2">
                <div className="w-44 h-44 mx-auto bg-white border border-slate-200 rounded-lg p-3 flex items-center justify-center shadow-2xs">
                  {qrData ? (
                    <svg
                      className="w-full h-full text-slate-900"
                      viewBox={`0 0 ${qrData.count} ${qrData.count}`}
                      shapeRendering="crispEdges"
                    >
                      {qrData.modules.map((row, r) =>
                        row.map((isDark, c) =>
                          isDark ? (
                            <rect
                              key={`${r}-${c}`}
                              x={c}
                              y={r}
                              width="1"
                              height="1"
                              fill="#0F172A"
                            />
                          ) : null
                        )
                      )}
                    </svg>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                      Loading QR...
                    </div>
                  )}
                </div>
                <span className="text-xs text-slate-500 block">
                  Scan in your wallet app to pay
                </span>
              </div>

              {/* Copy Amount Box */}
              <div className="space-y-1 min-w-0">
                <span className="text-xs font-medium text-slate-600 block">
                  Amount:
                </span>
                <div className="p-2.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between gap-2 min-w-0">
                  <span className="font-mono text-xs font-bold text-slate-900 truncate">
                    {quote.amountIn} {quote.assetSymbol}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(quote.amountIn, "amount")}
                    className="shrink-0 px-2.5 py-1 text-xs border border-slate-200 rounded-md text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    {copiedField === "amount" ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>

              {/* Deposit Address Box */}
              <div className="space-y-1 min-w-0">
                <span className="text-xs font-medium text-slate-600 block">
                  Deposit address (Base):
                </span>
                <div className="p-2.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between gap-2 min-w-0">
                  <span className="font-mono text-xs text-slate-800 truncate">
                    {depositAddress}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(depositAddress, "address")}
                    className="shrink-0 px-2.5 py-1 text-xs border border-slate-200 rounded-md text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    {copiedField === "address" ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>

              {/* Client Refund Address */}
              <div className="space-y-1 min-w-0">
                <label className="text-xs font-medium text-slate-700 flex items-center justify-between">
                  <span>Your refund address (Base):</span>
                  <span className="text-slate-400 text-[11px]">Recommended</span>
                </label>
                <input
                  type="text"
                  placeholder="0x... (your Base wallet address for automated returns)"
                  value={refundAddress}
                  onChange={(e) => setRefundAddress(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-400"
                />
              </div>

              {/* Dev State Switcher */}
              {!isProduction && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500 font-mono">
                    <span>Dev State Preview</span>
                    <span>{paymentStatus}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-xs font-mono">
                    {["awaiting", "processing", "paid", "expired", "underpaid", "refunded"].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleSimulateState(st)}
                        className={`py-1 px-1.5 rounded-md border text-center transition-colors ${
                          paymentStatus === st
                            ? "bg-slate-900 text-white border-slate-900 font-bold"
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 4-Step Payment Timeline */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
              <span className="text-xs font-semibold text-slate-700 block">
                Payment progress
              </span>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50">
                  <div className="flex items-center justify-between font-medium text-slate-900">
                    <span>1. Created</span>
                    <span className="text-emerald-600">✓</span>
                  </div>
                  <span className="text-[11px] text-slate-500">Invoice ready</span>
                </div>

                <div
                  className={`p-2.5 rounded-lg border transition-colors ${
                    paymentStatus === "paid" || paymentStatus === "processing"
                      ? "border-slate-200 bg-slate-50 text-slate-900 font-medium"
                      : "border-slate-200 bg-slate-50/60 text-slate-400"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span>2. Deposit</span>
                    <span>{paymentStatus === "paid" || paymentStatus === "processing" ? "✓" : "Waiting"}</span>
                  </div>
                  <span className="text-[11px] text-slate-500">Base transfer</span>
                </div>

                <div
                  className={`p-2.5 rounded-lg border transition-colors ${
                    paymentStatus === "paid"
                      ? "border-slate-200 bg-slate-50 text-slate-900 font-medium"
                      : "border-slate-200 bg-slate-50/60 text-slate-400"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span>3. Converted</span>
                    <span>{paymentStatus === "paid" ? "✓" : "Pending"}</span>
                  </div>
                  <span className="text-[11px] text-slate-500">USDC swap</span>
                </div>

                <div
                  className={`p-2.5 rounded-lg border transition-colors ${
                    paymentStatus === "paid"
                      ? "border-slate-200 bg-slate-50 text-slate-900 font-medium"
                      : "border-slate-200 bg-slate-50/60 text-slate-400"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span>4. Completed</span>
                    <span>{paymentStatus === "paid" ? "✓" : "Pending"}</span>
                  </div>
                  <span className="text-[11px] text-slate-500">Delivered</span>
                </div>
              </div>
            </div>
          </div>

          {/* =================================================================
              RECEIPT CARD (Left on desktop, second on mobile)
              ================================================================= */}
          <div className="order-2 lg:order-1 lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 sm:p-9 shadow-2xs relative min-w-0">
            {/* Header: Title and Status */}
            <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="font-mono text-xs text-slate-500 block">
                  Invoice
                </span>
                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                  {invoice.display_id || "INV-0042"}
                </h1>
              </div>

              {/* Status (NO pills) */}
              <div>
                {paymentStatus === "paid" ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <span className="w-2 h-2 rounded-full bg-emerald-600" />
                    Paid
                  </span>
                ) : paymentStatus === "expired" ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700">
                    <span className="w-2 h-2 rounded-full bg-rose-600" />
                    Expired
                  </span>
                ) : paymentStatus === "underpaid" ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700">
                    <span className="w-2 h-2 rounded-full bg-rose-600" />
                    Underpaid
                  </span>
                ) : paymentStatus === "refunded" ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <span className="w-2 h-2 rounded-full bg-slate-500" />
                    Refunded
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    Awaiting payment
                  </span>
                )}
              </div>
            </div>

            {/* Dates */}
            <div className="py-3.5 border-b border-slate-100 grid grid-cols-2 gap-4 text-xs text-slate-500">
              <div>
                <span>Issue date:</span>{" "}
                <span className="font-medium text-slate-900">{invoice.issue_date || "Nov 6, 2026"}</span>
              </div>
              <div className="text-right">
                <span>Due date:</span>{" "}
                <span className="font-medium text-slate-900">{invoice.due_date || "Nov 20, 2026"}</span>
              </div>
            </div>

            {/* Parties */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-5 border-b border-slate-100 text-xs sm:text-sm">
              <div className="space-y-0.5">
                <span className="text-slate-400 text-xs font-medium block">
                  Payee
                </span>
                <p className="font-bold text-slate-900">
                  {invoice.freelancer_name}
                </p>
                <p className="font-mono text-xs text-slate-500">
                  {invoice.freelancer_id}
                </p>
              </div>

              <div className="space-y-0.5 sm:text-right">
                <span className="text-slate-400 text-xs font-medium block">
                  Billed to
                </span>
                <p className="font-bold text-slate-900">
                  {invoice.client_name}
                </p>
                <p className="text-xs text-slate-500">
                  {invoice.client_email || "billing@acme.com"}
                </p>
              </div>
            </div>

            {/* Itemized row */}
            <div className="py-5 space-y-3 font-mono text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="font-sans text-xs sm:text-sm font-medium text-slate-900">
                  {invoice.description || "Brand identity design and style guidelines"}
                </span>
                <div className="flex-1 border-b border-dotted border-slate-200 mx-2" />
                <span className="font-bold tabular-nums text-xs sm:text-sm text-slate-900">
                  ${formattedAmount}
                </span>
              </div>
            </div>

            {/* Subtotal & Total Due with PAID Stamp */}
            <div className="pt-3 border-t border-slate-100 space-y-2 font-mono relative">
              <div className="flex justify-between text-xs text-slate-500">
                <span>SUBTOTAL (USD)</span>
                <span className="tabular-nums font-bold text-slate-800">${formattedAmount}</span>
              </div>

              <div className="flex items-baseline justify-between text-base sm:text-xl font-bold text-slate-900">
                <div>
                  <span className="text-xs text-slate-400 block font-sans font-medium">TOTAL DUE</span>
                  <span className="tabular-nums font-bold text-2xl text-slate-900">
                    ${formattedAmount}
                  </span>
                </div>

                {/* PAID Stamp in Lower Right */}
                {paymentStatus === "paid" && (
                  <div className="pointer-events-none select-none shrink-0 ml-4">
                    <div className="border border-emerald-600 text-emerald-700 font-mono font-bold tracking-widest px-3 py-1 uppercase text-sm rounded-md bg-emerald-50">
                      PAID
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Receipt Footer */}
            <div className="mt-8 pt-3 border-t border-slate-100 text-xs text-slate-500 space-y-1 font-mono">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <span>Receipt ID: 9k2pXy41faZ8tM19bQdE2vL4mP8sT9n</span>
                {paymentStatus === "paid" && (
                  <span className="text-emerald-700 font-sans font-medium">
                    Payment confirmed
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          TAB 2: AUDIT & RECEIPT DETAILS
          =================================================================== */}
      {activeTab === "audit" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs space-y-5 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Payment receipt & confirmation</h2>
              <p className="text-xs text-slate-500">
                Detailed transaction records for bookkeeping and accounting.
              </p>
            </div>
          </div>

          <div className="space-y-3 font-mono text-xs">
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-slate-500 block font-medium">Transaction receipt link:</span>
              <a
                href={`https://testnet.nearblocks.io/txns/${invoice.near_tx_hash}`}
                target="_blank"
                rel="noreferrer"
                className="text-slate-900 hover:underline flex items-center gap-1.5 break-all font-semibold"
              >
                <span>{invoice.near_tx_hash}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              </a>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-slate-500 block font-medium">Deposit address (Base network):</span>
              <span className="text-slate-900 break-all">{depositAddress}</span>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-slate-500 block font-medium">Currency received:</span>
              <span className="text-slate-900">USDC</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
