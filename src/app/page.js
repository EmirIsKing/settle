"use client";

import { useState, useEffect } from "react";
import { Plus, ArrowUpRight, CheckCircle2, Clock, ShieldCheck, Copy, Check, ExternalLink, Search, RefreshCw } from "lucide-react";

export default function FreelancerDashboard() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [filter, setFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [creating, setCreating] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    freelancerName: "Alex Chen Design Studio",
    clientName: "",
    clientEmail: "",
    description: "",
    amountUsd: "150.00",
    dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
  });

  const freelancerId = "settle-freelancer.testnet";

  const loadInvoices = async () => {
    try {
      const res = await fetch(`/api/invoices?freelancerId=${freelancerId}`);
      const data = await res.json();
      if (data.invoices) {
        setInvoices(data.invoices);
      }
    } catch (err) {
      console.error("Failed to load invoices", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvoices();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, freelancerId }),
      });
      const data = await res.json();
      if (data.success) {
        setShowCreateModal(false);
        setFormData({
          freelancerName: "Alex Chen Design Studio",
          clientName: "",
          clientEmail: "",
          description: "",
          amountUsd: "150.00",
          dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
        });
        await loadInvoices();
      } else {
        alert("Creation failed: " + (data.error || "Unknown error"));
      }
    } catch (err) {
      alert("Error creating invoice: " + err.message);
    } finally {
      setCreating(false);
    }
  };

  const copyLink = (id) => {
    const url = `${window.location.origin}/invoice/${id}`;
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredInvoices = invoices.filter((inv) => {
    if (filter === "PAID" && inv.status !== "PAID") return false;
    if (filter === "PENDING" && inv.status !== "PENDING") return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        inv.id.toLowerCase().includes(q) ||
        inv.client_name.toLowerCase().includes(q) ||
        (inv.description && inv.description.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const totalSettled = invoices
    .filter((i) => i.status === "PAID")
    .reduce((acc, i) => acc + i.amount_usd, 0);
  const pendingCount = invoices.filter((i) => i.status === "PENDING").length;

  return (
    <div className="space-y-8">
      {/* Top Banner & Primary Action */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-[#11131A] p-6 sm:p-8 rounded-2xl border border-white/[0.08] shadow-xl relative overflow-hidden">
        {/* Subtle background ambient mesh */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="space-y-2 relative z-10 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              NEAR Testnet (tUSDC)
            </span>
            <span className="text-zinc-500 text-xs">•</span>
            <span className="text-zinc-400 text-xs font-mono">{freelancerId}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Freelancer Invoicing & Settlement
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Bill clients in USD. They pay in any asset on Base, Arbitrum, Ethereum, or Solana via NEAR Intents. You receive tUSDC on NEAR with zero gas fees.
          </p>
        </div>

        <div className="flex items-center gap-3 relative z-10">
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-sm transition shadow-lg shadow-emerald-500/10"
          >
            <Plus className="w-4 h-4 text-zinc-950 stroke-[2.5]" />
            <span>New Invoice</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Settled */}
        <div className="bg-[#11131A] p-5 rounded-xl border border-white/[0.07] shadow-sm space-y-2">
          <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">Total Settled</span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white tracking-tight">{totalSettled.toFixed(2)}</span>
            <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wide">tUSDC</span>
          </div>
          <p className="text-xs text-zinc-500">Delivered directly to contractor on NEAR</p>
        </div>

        {/* Pending Invoices */}
        <div className="bg-[#11131A] p-5 rounded-xl border border-white/[0.07] shadow-sm space-y-2">
          <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">Pending Invoices</span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white tracking-tight">{pendingCount}</span>
            <span className="text-xs font-medium text-amber-400">Awaiting Client</span>
          </div>
          <p className="text-xs text-zinc-500">Cross-chain payment links active</p>
        </div>

        {/* Gas Fees Incurred */}
        <div className="bg-[#11131A] p-5 rounded-xl border border-white/[0.07] shadow-sm space-y-2">
          <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">Contractor Gas Incurred</span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-emerald-400 tracking-tight">0 NEAR</span>
          </div>
          <p className="text-xs text-zinc-500">100% sponsored via NEP-366 relayer</p>
        </div>
      </div>

      {/* Ledger Table Container */}
      <div className="bg-[#11131A] rounded-2xl border border-white/[0.08] shadow-md overflow-hidden">
        {/* Table Toolbar */}
        <div className="p-4 sm:p-5 border-b border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 bg-black/30 p-1 rounded-lg border border-white/[0.06] w-fit">
            <button
              onClick={() => setFilter("ALL")}
              className={`px-3 py-1 rounded-md text-xs font-medium transition ${
                filter === "ALL" ? "bg-white/10 text-white shadow-sm" : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              All ({invoices.length})
            </button>
            <button
              onClick={() => setFilter("PAID")}
              className={`px-3 py-1 rounded-md text-xs font-medium transition ${
                filter === "PAID" ? "bg-emerald-500/20 text-emerald-300 shadow-sm" : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Paid ({invoices.filter((i) => i.status === "PAID").length})
            </button>
            <button
              onClick={() => setFilter("PENDING")}
              className={`px-3 py-1 rounded-md text-xs font-medium transition ${
                filter === "PENDING" ? "bg-amber-500/20 text-amber-300 shadow-sm" : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Pending ({pendingCount})
            </button>
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-zinc-500" />
            <input
              type="text"
              placeholder="Search invoices..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/[0.03] border border-white/10 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500/60"
            />
          </div>
        </div>

        {/* Invoices Table */}
        {loading ? (
          <div className="p-16 text-center text-sm text-zinc-500 flex flex-col items-center justify-center gap-2">
            <RefreshCw className="w-5 h-5 animate-spin text-zinc-600" />
            <span>Loading ledger records...</span>
          </div>
        ) : filteredInvoices.length === 0 ? (
          <div className="p-16 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-white/[0.04] border border-white/10 flex items-center justify-center mx-auto text-zinc-500">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-zinc-300 font-medium text-sm">No invoices found</p>
              <p className="text-zinc-500 text-xs mt-1">
                {searchQuery ? "Try a different search term" : "Create your first invoice to generate a payment link."}
              </p>
            </div>
            {!searchQuery && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-semibold shadow-sm transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Create Invoice
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-zinc-300">
              <thead className="bg-black/20 text-[11px] uppercase tracking-wider text-zinc-400 font-semibold border-b border-white/[0.06]">
                <tr>
                  <th className="px-5 py-3.5">Invoice #</th>
                  <th className="px-5 py-3.5">Client & Service</th>
                  <th className="px-5 py-3.5 whitespace-nowrap">Due Date</th>
                  <th className="px-5 py-3.5 whitespace-nowrap">Amount</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 whitespace-nowrap">Verification</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-white/[0.02] transition">
                    <td className="px-5 py-4 font-mono text-xs font-medium text-white whitespace-nowrap">
                      <a href={`/invoice/${inv.id}`} className="hover:text-emerald-400 transition">
                        {inv.id}
                      </a>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-white text-sm">{inv.client_name}</p>
                      <p className="text-xs text-zinc-400 truncate max-w-xs">{inv.description}</p>
                    </td>
                    <td className="px-5 py-4 text-xs text-zinc-400 whitespace-nowrap">
                      {inv.due_date}
                    </td>
                    <td className="px-5 py-4 font-bold text-white text-sm whitespace-nowrap">
                      {inv.amount_usd.toFixed(2)} tUSDC
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      {inv.status === "PAID" ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          Paid
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-300 border border-amber-500/20">
                          <Clock className="w-3.5 h-3.5 text-amber-400" />
                          Pending
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      {inv.status === "PAID" ? (
                        <div className="flex flex-col gap-1 text-[11px] whitespace-nowrap">
                          {inv.near_tx_hash && !inv.near_tx_hash.startsWith("sim_") ? (
                            <>
                              <span className="inline-flex items-center gap-1 text-emerald-400 font-medium whitespace-nowrap">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                REAL (NEAR Testnet)
                              </span>
                              <a
                                href={`https://testnet.nearblocks.io/txns/${inv.near_tx_hash}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-zinc-500 hover:text-zinc-300 inline-flex items-center gap-1 font-mono text-[10px]"
                              >
                                <span>{inv.near_tx_hash.substring(0, 10)}...</span>
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            </>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-amber-300 font-medium whitespace-nowrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                              SIMULATED (offline mode)
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-[11px] text-zinc-500 font-medium whitespace-nowrap">
                          SIMULATED Deposit leg
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => copyLink(inv.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-white/10 hover:bg-white/[0.06] text-zinc-300 transition"
                        title="Copy payment link"
                      >
                        {copiedId === inv.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span className="text-emerald-400">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3 text-zinc-400" />
                            <span>Link</span>
                          </>
                        )}
                      </button>
                      <a
                        href={`/invoice/${inv.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/20 transition"
                      >
                        <span>View</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* New Invoice Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#141721] rounded-2xl border border-white/10 max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <div>
                <h3 className="text-lg font-bold text-white tracking-tight">Create New Invoice</h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Generates an itemized bill with tamper-proof terms registered on NEAR.
                </p>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-zinc-500 hover:text-white text-sm px-2 py-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 text-xs">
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
                  placeholder="e.g. Acme Corporation"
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
                <input
                  type="text"
                  required
                  placeholder="e.g. Smart Contract Security Audit & Frontend Integration"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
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
              <details className="group p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-zinc-300">
                <summary className="flex items-center justify-between cursor-pointer text-xs font-semibold text-amber-400 select-none">
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Demo mode signing notice (click to expand)</span>
                  </span>
                  <span className="text-[10px] text-zinc-400 group-open:rotate-180 transition">▼</span>
                </summary>
                <p className="text-[11px] text-zinc-400 leading-relaxed mt-2 pt-2 border-t border-amber-500/15">
                  In this testnet demo, terms are signed using the server-assisted testnet key (<code className="text-zinc-300 font-mono">settle-freelancer.testnet</code>) and relayed gasless to <code className="text-zinc-300">settle-contract.testnet</code>. In production, terms are signed client-side via a browser-held function-call access key with zero server custody.
                </p>
              </details>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-zinc-400 hover:text-white transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-emerald-600/50 text-zinc-950 font-semibold text-sm transition shadow-md flex items-center gap-2"
                >
                  {creating && <RefreshCw className="w-4 h-4 animate-spin text-zinc-950" />}
                  <span>{creating ? "Signing & Creating..." : "Generate Invoice Link"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
