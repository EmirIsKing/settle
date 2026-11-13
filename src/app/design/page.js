"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Sparkles,
  Zap,
  CheckCircle2,
  Copy,
  Check,
  RefreshCw,
  Clock,
  ShieldCheck,
  ArrowRight,
  TrendingUp
} from "lucide-react";
import { getQrModules } from "@/lib/qrcode";

export default function DesignSystemPage() {
  const [stampKey, setStampKey] = useState(0);
  const [copied, setCopied] = useState(false);
  const [countdownSeconds, setCountdownSeconds] = useState(587);
  const [timerRunning, setTimerRunning] = useState(true);
  const [inputValue, setInputValue] = useState("1,250.00");
  const [buttonLoading, setButtonLoading] = useState(false);

  const depositAddress = "0x71C9482b4B892c9fA441d8e18B3746d8847149b2";

  const qrData = useMemo(() => {
    try {
      return getQrModules(depositAddress);
    } catch {
      return null;
    }
  }, [depositAddress]);

  useEffect(() => {
    if (!timerRunning || countdownSeconds <= 0) return;
    const interval = setInterval(() => {
      setCountdownSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning, countdownSeconds]);

  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const timerPercent = (countdownSeconds / 600) * 100;

  const handleCopy = (text) => {
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-16 pb-20 w-full max-w-full min-w-0">
      {/* Header Banner */}
      <header className="glass-panel p-6 sm:p-8 rounded-2xl shadow-glass space-y-4 border border-slate-200">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#00EC97] animate-ping" />
              <span className="text-xs font-mono font-bold text-emerald-700 uppercase tracking-wider block">
                Design System v3.0 &bull; Light Web3
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Settle Protocol Design System
            </h1>
            <p className="text-sm sm:text-base text-slate-500 max-w-2xl">
              Authentic, clean Web3 visual language. Crisp slate hierarchy, glassmorphic panels, NEAR emerald highlights, and noticeable physics-based motion.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/"
              className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 transition-all shadow-sm"
            >
              Back to Overview
            </Link>
          </div>
        </div>

        {/* Quick Specs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 text-xs text-slate-500 font-medium">
          <div>
            <span className="block text-slate-400">Canvas Base:</span>
            <span className="font-semibold text-slate-900">#F8FAFC &bull; Ambient Mesh</span>
          </div>
          <div>
            <span className="block text-slate-400">Borders:</span>
            <span className="font-semibold text-slate-900">1px Hairline (#E2E8F0)</span>
          </div>
          <div>
            <span className="block text-slate-400">Primary Accents:</span>
            <span className="font-semibold text-[#00B371]">NEAR #00EC97 &bull; Base #2563EB</span>
          </div>
          <div>
            <span className="block text-slate-400">Typography:</span>
            <span className="font-semibold text-slate-900">DM Sans &bull; JetBrains Mono</span>
          </div>
        </div>
      </header>

      {/* 01. Color Tokens */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">01. Color Palette</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          <div className="glass-panel p-3 rounded-xl border border-slate-200 shadow-sm">
            <div className="h-12 w-full rounded-lg bg-[#F8FAFC] border border-slate-200 mb-2" />
            <span className="text-xs font-semibold text-slate-900 block">Canvas</span>
            <span className="font-mono text-[11px] text-slate-400">#F8FAFC</span>
          </div>
          <div className="glass-panel p-3 rounded-xl border border-slate-200 shadow-sm">
            <div className="h-12 w-full rounded-lg bg-white border border-slate-200 mb-2" />
            <span className="text-xs font-semibold text-slate-900 block">Surface Glass</span>
            <span className="font-mono text-[11px] text-slate-400">#FFFFFF</span>
          </div>
          <div className="glass-panel p-3 rounded-xl border border-slate-200 shadow-sm">
            <div className="h-12 w-full rounded-lg bg-[#0F172A] mb-2" />
            <span className="text-xs font-semibold text-slate-900 block">Slate Ink</span>
            <span className="font-mono text-[11px] text-slate-400">#0F172A</span>
          </div>
          <div className="glass-panel p-3 rounded-xl border border-slate-200 shadow-sm">
            <div className="h-12 w-full rounded-lg bg-[#64748B] mb-2" />
            <span className="text-xs font-semibold text-slate-900 block">Muted Slate</span>
            <span className="font-mono text-[11px] text-slate-400">#64748B</span>
          </div>
          <div className="glass-panel p-3 rounded-xl border border-slate-200 shadow-sm">
            <div className="h-12 w-full rounded-lg bg-[#00EC97] mb-2 shadow-sm" />
            <span className="text-xs font-semibold text-slate-900 block">NEAR Emerald</span>
            <span className="font-mono text-[11px] text-slate-400">#00EC97</span>
          </div>
          <div className="glass-panel p-3 rounded-xl border border-slate-200 shadow-sm">
            <div className="h-12 w-full rounded-lg bg-[#2563EB] mb-2" />
            <span className="text-xs font-semibold text-slate-900 block">Protocol Blue</span>
            <span className="font-mono text-[11px] text-slate-400">#2563EB</span>
          </div>
          <div className="glass-panel p-3 rounded-xl border border-slate-200 shadow-sm">
            <div className="h-12 w-full rounded-lg bg-[#E11D48] mb-2" />
            <span className="text-xs font-semibold text-slate-900 block">Rose Alert</span>
            <span className="font-mono text-[11px] text-slate-400">#E11D48</span>
          </div>
        </div>
      </section>

      {/* 02. Noticeable Animations Showcase */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">02. Noticeable Animations & Motion</h2>
          <span className="text-xs font-mono text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
            GPU-Accelerated &bull; Emil Kowalski Curves
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {/* Animated Floating Card */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-200 shadow-glass flex flex-col items-center justify-center text-center space-y-3">
            <span className="text-xs font-mono text-slate-400 uppercase font-semibold">Float & Elevation</span>
            <div className="animate-float p-4 rounded-xl bg-white border border-slate-200 shadow-glow-near">
              <Zap className="w-6 h-6 text-[#00EC97]" />
            </div>
            <p className="text-xs text-slate-500">
              6s ease-in-out infinite loop with -8px subtle translateY.
            </p>
          </div>

          {/* Pulse Glow Aura */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-200 shadow-glass flex flex-col items-center justify-center text-center space-y-3">
            <span className="text-xs font-mono text-slate-400 uppercase font-semibold">Pulse Glow Aura</span>
            <div className="animate-pulse-glow p-4 rounded-xl bg-emerald-50 border border-emerald-200">
              <ShieldCheck className="w-6 h-6 text-emerald-600" />
            </div>
            <p className="text-xs text-slate-500">
              3s smooth bloom highlighting verified smart contracts.
            </p>
          </div>

          {/* Interactive Stamp Trigger */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-200 shadow-glass flex flex-col items-center justify-center text-center space-y-3">
            <span className="text-xs font-mono text-slate-400 uppercase font-semibold">Verified Stamp Pop</span>
            <div key={stampKey} className="animate-stamp">
              <div className="border-2 border-emerald-600 text-emerald-700 font-mono font-extrabold tracking-widest px-4 py-1.5 uppercase text-sm rounded-xl bg-emerald-50/90 shadow-glow-near">
                PAID &bull; ON-CHAIN
              </div>
            </div>
            <button
              onClick={() => setStampKey((k) => k + 1)}
              className="px-3 py-1 text-xs font-semibold rounded-lg border border-slate-200 hover:bg-slate-100 transition-colors"
            >
              Replay Stamp Animation
            </button>
          </div>
        </div>
      </section>

      {/* 03. Action Buttons */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">03. Buttons & Actions</h2>
        <div className="glass-panel p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <button
              type="button"
              className="relative group overflow-hidden px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-all shadow-sm hover:shadow-elevation active:scale-[0.98]"
            >
              <div className="absolute inset-0 w-1/2 h-full bg-gradient-to-r from-transparent via-white/10 to-transparent transform -skew-x-12 -translate-x-full group-hover:translate-x-[300%] transition-transform duration-1000" />
              <span>Primary Button (Shine)</span>
            </button>

            <button
              type="button"
              className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm active:scale-[0.98]"
            >
              Secondary Glass Button
            </button>

            <button
              type="button"
              onClick={() => {
                setButtonLoading(true);
                setTimeout(() => setButtonLoading(false), 2000);
              }}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition-all shadow-sm flex items-center justify-center gap-2"
            >
              {buttonLoading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Settling on NEAR...</span>
                </>
              ) : (
                <span>Test Busy State</span>
              )}
            </button>

            <button
              type="button"
              disabled
              className="px-5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-400 text-xs font-semibold cursor-not-allowed"
            >
              Disabled State
            </button>
          </div>
        </div>
      </section>

      {/* 04. Real Scannable SVG QR Code */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">04. Real SVG QR Code</h2>
        <div className="glass-panel p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center gap-8">
          <div className="relative w-44 h-44 bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-center shadow-sm shrink-0">
            {/* Corner Markers */}
            <div className="absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-slate-900 rounded-tl-sm" />
            <div className="absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-slate-900 rounded-tr-sm" />
            <div className="absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-slate-900 rounded-bl-sm" />
            <div className="absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-slate-900 rounded-br-sm" />

            {qrData && (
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
            )}
          </div>

          <div className="space-y-3">
            <h3 className="text-base font-bold text-slate-900">
              Scannable Deposit Address QR
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed max-w-md">
              Pure client-side SVG generation. Encodes the 1Click deposit address directly so standard mobile wallets (MetaMask, Coinbase Wallet, Phantom, Zerion) scan without error.
            </p>
            <div className="font-mono text-xs text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-200 break-all max-w-md">
              {depositAddress}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
