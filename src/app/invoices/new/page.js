"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, ArrowLeft, RefreshCw } from "lucide-react";

export default function NewInvoicePage() {
  const router = useRouter();
  const freelancerId = "settle-freelancer.testnet";

  const [formData, setFormData] = useState({
    freelancerName: "Alex Chen Design Studio",
    clientName: "Acme International Ltd",
    clientEmail: "billing@acme.com",
    description: "Full-Stack Web3 Integration & UI Sprint",
    amountUsd: "150.00",
    dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, freelancerId }),
      });
      const data = await res.json();
      if (data.success && data.invoice) {
        router.push(`/invoice/${data.invoice.id}`);
      } else {
        alert("Failed to create invoice: " + (data.error || "Unknown error"));
      }
    } catch (err) {
      alert("Error creating invoice: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const amountNumber = parseFloat(formData.amountUsd) || 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back button */}
      <div>
        <button
          onClick={() => router.push("/")}
          className="text-xs font-medium text-zinc-400 hover:text-white transition inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Invoices Ledger</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form Column */}
        <div className="lg:col-span-7 bg-[#11131A] rounded-2xl p-6 sm:p-7 border border-white/[0.08] shadow-xl space-y-6">
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">Create New Invoice</h1>
            <p className="text-xs text-zinc-400 mt-1">
              Bill your client in USD. They can pay in any currency or chain; you receive tUSDC on NEAR.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                Your Name / Business Name (Payee)
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Alex Chen Design Studio"
                value={formData.freelancerName}
                onChange={(e) => setFormData({ ...formData, freelancerName: e.target.value })}
                className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                Client / Company Name
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Acme International Ltd"
                value={formData.clientName}
                onChange={(e) => setFormData({ ...formData, clientName: e.target.value })}
                className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                Client Email (Optional)
              </label>
              <input
                type="email"
                placeholder="billing@acme.com"
                value={formData.clientEmail}
                onChange={(e) => setFormData({ ...formData, clientEmail: e.target.value })}
                className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                Description
              </label>
              <textarea
                rows={3}
                required
                placeholder="e.g. Full-Stack Web3 Integration & UI Sprint"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500 resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                  Amount (USD)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-zinc-400 font-bold">$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="1.00"
                    required
                    value={formData.amountUsd}
                    onChange={(e) => setFormData({ ...formData, amountUsd: e.target.value })}
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl pl-7 pr-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                  Due Date
                </label>
                <input
                  type="date"
                  required
                  value={formData.dueDate}
                  onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                  className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Collapsed One-Line Demo Signing Notice */}
            <details className="group p-3.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-zinc-300">
              <summary className="flex items-center justify-between cursor-pointer text-xs font-semibold text-amber-400 select-none">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Demo mode signing notice (click to expand)</span>
                </span>
                <span className="text-[10px] text-zinc-400 group-open:rotate-180 transition">▼</span>
              </summary>
              <p className="text-[11px] text-zinc-400 leading-relaxed mt-2 pt-2 border-t border-amber-500/15">
                In this testnet demo, terms are signed using the server-assisted testnet key (<code className="text-zinc-300 font-mono">settle-freelancer.testnet</code>) and relayed gasless to <code className="text-zinc-300">settle-contract.testnet</code>. In production mode, terms are signed client-side via a browser-held function-call access key with zero server custody.
              </p>
            </details>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-emerald-600/50 text-zinc-950 font-bold text-sm transition shadow-lg shadow-emerald-500/10 flex items-center justify-center gap-2"
            >
              {submitting && <RefreshCw className="w-4 h-4 animate-spin text-zinc-950" />}
              <span>{submitting ? "Signing & Creating On-Chain..." : "Generate Shareable Payment Link"}</span>
            </button>
          </form>
        </div>

        {/* Live Client Preview Column */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="font-semibold uppercase tracking-wider">Live Client Preview</span>
            <span className="text-[10px] bg-white/[0.06] px-2 py-0.5 rounded text-zinc-400">Preview</span>
          </div>

          <div className="bg-[#141721] rounded-2xl border border-white/[0.08] p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
              <span className="font-mono text-xs text-zinc-500">inv_preview_#</span>
              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20 font-medium">
                Awaiting payment
              </span>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] uppercase text-zinc-500 font-semibold tracking-wider">Payee</span>
              <p className="text-sm font-bold text-white">{formData.freelancerName || "Alex Chen Design Studio"}</p>
              <p className="text-xs text-zinc-500 font-mono">{freelancerId}</p>
            </div>

            <div className="space-y-1 pt-1 border-t border-white/[0.04]">
              <span className="text-[10px] uppercase text-zinc-500 font-semibold tracking-wider">Billed To</span>
              <p className="text-sm font-bold text-white">{formData.clientName || "Client Name"}</p>
              {formData.clientEmail && (
                <p className="text-xs text-zinc-400">{formData.clientEmail}</p>
              )}
            </div>

            <div className="p-3 bg-black/20 rounded-xl border border-white/[0.04] space-y-1">
              <span className="text-[10px] uppercase text-zinc-500 font-semibold tracking-wider">Description</span>
              <p className="text-xs text-zinc-200">{formData.description || "Project description"}</p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/[0.06]">
              <div>
                <span className="text-xs text-zinc-400">Total Due</span>
                <p className="text-2xl font-bold text-white">${amountNumber.toFixed(2)} <span className="text-xs font-normal text-zinc-400">USD</span></p>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-zinc-500">Due</span>
                <p className="text-xs font-medium text-zinc-300">{formData.dueDate}</p>
              </div>
            </div>

            <div className="pt-2">
              <div className="w-full py-2 px-3 rounded-lg bg-white/[0.04] text-center text-[11px] text-zinc-400 border border-white/[0.06]">
                Client can pay with USDC, ETH, or SOL across networks
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
