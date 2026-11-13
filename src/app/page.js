"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Shield,
  Zap,
  Globe,
  Lock,
  ArrowUpRight,
  TrendingUp,
  CheckCircle2,
  RefreshCw,
  Sparkles
} from "lucide-react";
import { getQrModules } from "@/lib/qrcode";

export default function LandingPage() {
  const [copiedTx, setCopiedTx] = useState(false);

  const sampleAddress = "0x71C9482b4B892c9fA441d8e18B3746d8847149b2";
  const qrData = React.useMemo(() => {
    try {
      return getQrModules(sampleAddress);
    } catch {
      return null;
    }
  }, [sampleAddress]);

  const handleCopyTx = () => {
    navigator.clipboard?.writeText("9k2pXy41faZ8tM19bQdE2vL4mP8sT9n");
    setCopiedTx(true);
    setTimeout(() => setCopiedTx(false), 2000);
  };

  return (
    <div className="space-y-16 sm:space-y-24 py-2 sm:py-6 w-full max-w-full min-w-0">
      
      {/* ===================================================================
          1. HERO SECTION: LIGHT EMBOSSED 3D FEEL WITH FLOATING PHONE & ORBITING BADGES
          =================================================================== */}
      <section className="relative min-w-0 pt-4 pb-8 sm:pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center min-w-0">
          
          {/* Left Column: Headline & Action */}
          <div className="lg:col-span-7 space-y-6 min-w-0">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 bg-white/90 border border-slate-200 px-3.5 py-1.5 rounded-full shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Simple crypto invoicing for freelancers</span>
            </div>

            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold text-slate-900 tracking-tight leading-[1.05] text-balance">
              Find your flow, <br className="hidden sm:inline" />
              <span className="text-slate-900">onchain.</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl font-normal">
              Bill international clients in USD. They pay in USDC from their everyday wallet or exchange on Base. You receive 100% of your earnings with zero fee deductions.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/app"
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-all shadow-md active:scale-[0.98]"
              >
                <span>Launch app</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                href="/invoice/inv_1793908554081_f228b7"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-sm font-medium transition-all shadow-2xs active:scale-[0.98]"
              >
                <span>See sample invoice</span>
                <ExternalLink className="w-4 h-4 text-slate-400" />
              </Link>
            </div>

            {/* Quick feature checklist */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-6 text-xs text-slate-600 border-t border-slate-200/80">
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Zero fees charged to you</span>
              </div>
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Direct wallet payout</span>
              </div>
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Export CSV for taxes</span>
              </div>
            </div>
          </div>

          {/* Right Column: Floating Device Mockup with Orbiting Badges */}
          <div className="lg:col-span-5 flex justify-center relative min-w-0">
            <div className="relative w-full max-w-xs sm:max-w-sm">
              
              {/* Floating Orbit Badge 1 (Top Left): USDC Token */}
              <div className="absolute -top-4 -left-2 sm:-left-6 z-20 animate-float bg-white border border-slate-200 rounded-2xl p-2.5 sm:p-3 shadow-lg flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center font-bold text-xs text-blue-600">
                  $
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-900 block leading-tight">USDC on Base</span>
                  <span className="text-[10px] text-emerald-600 font-medium">Instant conversion</span>
                </div>
              </div>

              {/* Floating Orbit Badge 2 (Top Right): Shield / Security */}
              <div className="absolute -top-2 -right-2 sm:-right-4 z-20 animate-float-delayed bg-white border border-slate-200 rounded-2xl p-2 sm:p-2.5 shadow-lg flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                  <Shield className="w-3.5 h-3.5" />
                </div>
                <span className="text-[11px] font-semibold text-slate-800">Verified receipt</span>
              </div>

              {/* Mobile Phone Mockup Body */}
              <div className="relative rounded-[2.5rem] bg-slate-900 p-3 sm:p-3.5 shadow-2xl border-4 border-slate-800 mx-auto w-72 sm:w-80">
                {/* Notch */}
                <div className="absolute top-5 left-1/2 -translate-x-1/2 w-24 h-4 bg-slate-800 rounded-full z-30" />

                {/* Inner Screen */}
                <div className="rounded-[2rem] bg-white p-5 pt-8 space-y-4 text-slate-900 min-w-0 overflow-hidden">
                  
                  {/* Top Bar */}
                  <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-b border-slate-100 pb-3">
                    <span className="font-semibold text-slate-900">Settle Checkout</span>
                    <span className="text-[10px] text-emerald-600 font-medium">● Rate locked</span>
                  </div>

                  {/* Payment Card */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-1">
                    <span className="text-[11px] text-slate-500 uppercase tracking-wider block font-medium">Amount to pay</span>
                    <div className="font-mono text-2xl font-bold text-slate-900">
                      $3,500.00
                    </div>
                    <span className="text-[11px] text-slate-600 block">3,537.35 USDC &bull; Base network</span>
                  </div>

                  {/* Mini QR */}
                  <div className="w-28 h-28 mx-auto bg-white border border-slate-200 rounded-xl p-2 flex items-center justify-center shadow-2xs">
                    {qrData && (
                      <svg className="w-full h-full text-slate-900" viewBox={`0 0 ${qrData.count} ${qrData.count}`} shapeRendering="crispEdges">
                        {qrData.modules.map((row, r) =>
                          row.map((isDark, c) => isDark ? (
                            <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#0F172A" />
                          ) : null)
                        )}
                      </svg>
                    )}
                  </div>

                  {/* Success Banner */}
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-0.5">
                    <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-800">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Payment detected</span>
                    </div>
                    <span className="text-[10px] text-slate-500 block">Funds deposited to contractor</span>
                  </div>
                </div>
              </div>

              {/* Floating Orbit Badge 3 (Bottom Left): Zero Gas */}
              <div className="absolute -bottom-3 -left-1 sm:-left-4 z-20 animate-float bg-white border border-slate-200 rounded-2xl p-2 sm:p-2.5 shadow-lg flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 font-bold text-xs">
                  0%
                </div>
                <span className="text-[11px] font-semibold text-slate-800">Zero processing fees</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================
          2. VIBRANT LIME-GREEN SECTION (MATCHING REFERENCE IMAGE SECTION 3)
          =================================================================== */}
      <section className="rounded-[2.5rem] bg-gradient-to-br from-[#D9F99D] via-[#BEF264] to-[#A3E635] text-slate-950 p-8 sm:p-14 shadow-lg min-w-0 relative overflow-hidden">
        
        {/* Subtle decorative background waves */}
        <div className="absolute inset-0 opacity-15 pointer-events-none bg-[radial-gradient(#000_1px,transparent_1px)] [background-size:16px_16px]" />

        <div className="relative z-10 max-w-3xl mx-auto text-center space-y-3 mb-10 sm:mb-14">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-800/80">
            Frictionless client payments
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-950">
            Accept payments right from your client&apos;s smart wallet
          </h2>
          <p className="text-base text-slate-800 max-w-xl mx-auto font-medium">
            Your clients don&apos;t need to register an account, download new software, or bridge tokens manually.
          </p>
        </div>

        {/* 2 Floating White Cards inside the Lime Container */}
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 max-w-4xl mx-auto">
          
          {/* Card 1: Rate Guarantee */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-md space-y-4 hover:-translate-y-1 transition-transform">
            <div className="w-10 h-10 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-900 font-bold text-sm">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900">Guaranteed rate lock</h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Clients see the exact USDC amount required with a guaranteed 10-minute rate lock. No unexpected price swings.
              </p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-mono text-slate-700 flex justify-between items-center">
              <span>Send 1,212.80 USDC</span>
              <span className="text-emerald-700 font-semibold font-sans">09:48 remaining</span>
            </div>
          </div>

          {/* Card 2: Universal Scannable QR */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-md space-y-4 hover:-translate-y-1 transition-transform">
            <div className="w-10 h-10 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-900 font-bold text-sm">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900">Universal wallet scanning</h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Clients scan with Coinbase Wallet, MetaMask, Phantom, Rainbow, or any camera app to approve the payment in one tap.
              </p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-mono text-slate-700 truncate">
              Deposit: 0x71C9482b...49b2
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================
          3. DEEP ROYAL BLUE SECTION (MATCHING REFERENCE IMAGE SECTION 4)
          =================================================================== */}
      <section className="rounded-[2.5rem] bg-[#160D58] text-white p-8 sm:p-14 shadow-xl min-w-0 relative overflow-hidden">
        
        {/* Subtle ambient lighting inside dark container */}
        <div className="absolute top-0 right-0 w-64 h-64 sm:w-96 sm:h-96 max-w-full bg-blue-500/10 rounded-full blur-3xl pointer-events-none overflow-hidden" />
        <div className="absolute bottom-0 left-0 w-64 h-64 sm:w-96 sm:h-96 max-w-full bg-indigo-500/10 rounded-full blur-3xl pointer-events-none overflow-hidden" />

        <div className="relative z-10 max-w-2xl mx-auto text-center space-y-3 mb-10 sm:mb-14">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-200">
            Speed & Simplicity
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white">
            Invoicing that won&apos;t slow your clients down
          </h2>
          <p className="text-base text-blue-100/80 max-w-xl mx-auto">
            Traditional wire transfers take 3-5 days. Settle completes in seconds directly onchain.
          </p>
        </div>

        {/* 4 Glowing Cards inside the Deep Blue Container */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          
          <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-6 space-y-3 hover:bg-white/15 transition-all">
            <span className="text-2xl font-bold text-blue-300">01</span>
            <h3 className="text-base font-bold text-white">Zero client signup</h3>
            <p className="text-xs text-blue-100/70 leading-relaxed">
              Clients open the payment link in their browser and send funds without creating any account.
            </p>
          </div>

          <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-6 space-y-3 hover:bg-white/15 transition-all">
            <span className="text-2xl font-bold text-blue-300">02</span>
            <h3 className="text-base font-bold text-white">100% zero gas fees</h3>
            <p className="text-xs text-blue-100/70 leading-relaxed">
              All transaction processing fees are covered on our end. You keep every single dollar you invoice.
            </p>
          </div>

          <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-6 space-y-3 hover:bg-white/15 transition-all">
            <span className="text-2xl font-bold text-blue-300">03</span>
            <h3 className="text-base font-bold text-white">Direct wallet payout</h3>
            <p className="text-xs text-blue-100/70 leading-relaxed">
              Payments land in your personal NEAR wallet in native USDC with zero intermediary holding periods.
            </p>
          </div>

          <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-6 space-y-3 hover:bg-white/15 transition-all">
            <span className="text-2xl font-bold text-blue-300">04</span>
            <h3 className="text-base font-bold text-white">Automated refunds</h3>
            <p className="text-xs text-blue-100/70 leading-relaxed">
              If a quote window expires or an unfulfilled transfer occurs, funds are returned directly to the client.
            </p>
          </div>
        </div>
      </section>

      {/* ===================================================================
          4. SECURITY & VERIFICATION SECTION (MATCHING REFERENCE IMAGE SECTION 5)
          =================================================================== */}
      <section className="rounded-[2.5rem] bg-white border border-slate-200 p-8 sm:p-14 shadow-sm min-w-0">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center min-w-0">
          
          <div className="lg:col-span-6 space-y-4 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-900 font-bold">
              <Shield className="w-5 h-5 text-slate-800" />
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Protect your earnings with unrivaled onchain security
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Every invoice and payment receipt is cryptographically confirmed and immutable. Never argue over whether an invoice was sent, received, or paid.
            </p>

            <div className="pt-2 space-y-2 text-xs text-slate-600 font-medium">
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>Permanent public transaction receipts on NEAR blocks</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>Auditable for international tax filing and bookkeeping</span>
              </div>
            </div>
          </div>

          {/* Receipt Proof Card */}
          <div className="lg:col-span-6 min-w-0">
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-4 font-mono text-xs shadow-2xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 font-sans">
                <span className="font-bold text-slate-900 text-sm">Payment Confirmation</span>
                <span className="text-emerald-700 text-xs font-semibold">● Confirmed</span>
              </div>

              <div className="space-y-2 text-slate-700">
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Invoice ID:</span>
                  <span className="font-semibold text-slate-900">INV-0042</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Amount paid:</span>
                  <span className="font-semibold text-slate-900">$3,500.00 USDC</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Payer Network:</span>
                  <span className="text-slate-900">Base</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Settlement speed:</span>
                  <span className="text-emerald-700 font-semibold font-sans">12 seconds</span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                <span className="text-slate-400 truncate text-[11px]">Tx: 9k2pXy41faZ8tM19...</span>
                <button
                  onClick={handleCopyTx}
                  className="font-sans text-xs px-2.5 py-1 rounded-md border border-slate-200 bg-white text-slate-800 hover:bg-slate-100 transition-colors"
                >
                  {copiedTx ? "Copied" : "Copy receipt"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================
          5. COMPARISON / VALUE PROPOSITION SECTION
          =================================================================== */}
      <section className="rounded-[2.5rem] bg-gradient-to-br from-[#D9F99D] via-[#BEF264] to-[#A3E635] text-slate-950 p-8 sm:p-14 shadow-lg min-w-0">
        <div className="max-w-2xl mx-auto text-center space-y-3 mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-800/80">
            Keep your money
          </span>
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-950">
            Stop losing 3.5% to traditional payment processors
          </h2>
          <p className="text-base text-slate-800 font-medium">
            On a $5,000 project, legacy processors take over $175 in fees. With Settle, you keep the full $5,000.
          </p>
        </div>

        {/* 2-Side Comparison Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
          {/* Legacy Processors */}
          <div className="bg-white/80 rounded-2xl p-6 space-y-3 text-slate-700 border border-slate-900/10">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">Traditional Invoicing</span>
            <div className="text-2xl font-bold text-slate-900">$5,000 invoice</div>
            <div className="text-xs space-y-1 text-slate-500 pt-2 border-t border-slate-200">
              <div className="flex justify-between">
                <span>Processor fee (3.5%):</span>
                <span className="text-rose-600 font-semibold">-$175.00</span>
              </div>
              <div className="flex justify-between">
                <span>Transfer delay:</span>
                <span>3-5 business days</span>
              </div>
            </div>
            <div className="pt-2 font-bold text-sm text-slate-800">
              You receive: $4,825.00
            </div>
          </div>

          {/* Settle */}
          <div className="bg-slate-950 text-white rounded-2xl p-6 space-y-3 shadow-md">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 block">With Settle</span>
            <div className="text-2xl font-bold text-white">$5,000 invoice</div>
            <div className="text-xs space-y-1 text-slate-300 pt-2 border-t border-slate-800">
              <div className="flex justify-between">
                <span>Processing fee:</span>
                <span className="text-emerald-400 font-semibold">$0.00 (Zero)</span>
              </div>
              <div className="flex justify-between">
                <span>Settlement speed:</span>
                <span className="text-emerald-400 font-semibold">Instant (Seconds)</span>
              </div>
            </div>
            <div className="pt-2 font-bold text-sm text-emerald-400">
              You receive: $5,000.00 USDC
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================
          6. FINAL BOTTOM CALL TO ACTION (MATCHING REFERENCE IMAGE SECTION 7)
          =================================================================== */}
      <section className="rounded-[2.5rem] bg-[#160D58] text-white p-8 sm:p-14 shadow-xl text-center space-y-6 min-w-0 relative overflow-hidden">
        <div className="max-w-xl mx-auto space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-200">
            Start getting paid
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white">
            Discover your next move, onchain
          </h2>
          <p className="text-sm sm:text-base text-blue-100/80">
            Generate your first invoice in under two minutes. No monthly subscriptions, no complex setup.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/app"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-[#D9F99D] hover:bg-[#BEF264] text-slate-950 text-sm font-bold transition-all shadow-lg active:scale-[0.98]"
          >
            <span>Create your first invoice</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <Link
            href="/invoice/inv_1793908554081_f228b7"
            className="inline-flex items-center gap-2 px-6 py-4 rounded-2xl border border-white/20 bg-white/10 hover:bg-white/15 text-white text-sm font-medium transition-all active:scale-[0.98]"
          >
            <span>See live client checkout</span>
            <ArrowUpRight className="w-4 h-4 text-white/70" />
          </Link>
        </div>
      </section>
    </div>
  );
}
