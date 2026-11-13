"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Plus,
  ArrowUpRight,
  Copy,
  Check,
  ExternalLink,
  Search,
  Download,
  RefreshCw
} from "lucide-react";

const INITIAL_INVOICES = [
  {
    id: "inv_1793908554081_f228b7",
    display_id: "INV-0042",
    client_name: "Acme Global Ventures Ltd.",
    description: "Brand identity design and style guidelines",
    freelancer_name: "Alex Rivera",
    freelancer_id: "settle-freelancer.testnet",
    amount_usd: 3500.0,
    due_date: "Nov 20, 2026",
    status: "PAID",
    near_tx_hash: "9k2pXy41faZ8tM19bQdE2vL4mP8sT9n",
    settled_at: "Nov 6, 2026",
  },
  {
    id: "inv_1793908554082_a19c34",
    display_id: "INV-0043",
    client_name: "Hyperwave Studio Inc.",
    description: "Application interface design (12 screens)",
    freelancer_name: "Alex Rivera",
    freelancer_id: "settle-freelancer.testnet",
    amount_usd: 1200.0,
    due_date: "Nov 24, 2026",
    status: "PENDING",
    near_tx_hash: null,
    settled_at: null,
  },
  {
    id: "inv_1793908554083_d48e11",
    display_id: "INV-0044",
    client_name: "Protocol Labs Collective",
    description: "Design system and component library",
    freelancer_name: "Alex Rivera",
    freelancer_id: "settle-freelancer.testnet",
    amount_usd: 4250.0,
    due_date: "Nov 15, 2026",
    status: "PAID",
    near_tx_hash: "7xMbK21paL9tN48c3vW6qY5dE8mR1sP",
    settled_at: "Nov 5, 2026",
  },
  {
    id: "inv_1793908554084_c90b22",
    display_id: "INV-0045",
    client_name: "Northstar Digital Media",
    description: "Presentation design & marketing decks",
    freelancer_name: "Alex Rivera",
    freelancer_id: "settle-freelancer.testnet",
    amount_usd: 800.0,
    due_date: "Oct 31, 2026",
    status: "OVERDUE",
    near_tx_hash: null,
    settled_at: null,
  },
];

export default function DashboardPage() {
  const [invoices, setInvoices] = useState(INITIAL_INVOICES);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [filter, setFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [creating, setCreating] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    freelancerName: "Alex Rivera Studio",
    clientName: "",
    clientEmail: "",
    description: "",
    amountUsd: "1250.00",
    dueDate: "2026-11-20",
  });

  const freelancerId = "settle-freelancer.testnet";

  const loadInvoices = async () => {
    try {
      const res = await fetch(`/api/invoices?freelancerId=${freelancerId}`);
      if (res.ok) {
        const data = await res.json();
        if (data.invoices && data.invoices.length > 0) {
          const formatted = data.invoices.map((inv, idx) => ({
            ...inv,
            display_id: `INV-00${42 + idx}`,
            amount_usd: Number(inv.amount_usd || 0),
            due_date: inv.due_date || "Nov 20, 2026",
          }));
          setInvoices(formatted);
        }
      }
    } catch (err) {
      console.log("Using loaded invoices", err);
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
      if (data.success && data.invoice) {
        setShowCreateModal(false);
        const newInv = {
          ...data.invoice,
          display_id: `INV-00${invoices.length + 42}`,
          amount_usd: Number(data.invoice.amount_usd),
          due_date: data.invoice.due_date || "Nov 20, 2026",
        };
        setInvoices([newInv, ...invoices]);
        setFormData({
          freelancerName: "Alex Rivera Studio",
          clientName: "",
          clientEmail: "",
          description: "",
          amountUsd: "1250.00",
          dueDate: "2026-11-20",
        });
      } else {
        alert("Failed to create invoice: " + (data.error || "Unknown error"));
      }
    } catch (err) {
      alert("Error creating invoice: " + err.message);
    } finally {
      setCreating(false);
    }
  };

  const copyLink = (id) => {
    const url = `${window.location.origin}/invoice/${id}`;
    navigator.clipboard?.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredInvoices = invoices.filter((inv) => {
    if (filter === "PAID" && inv.status !== "PAID") return false;
    if (filter === "PENDING" && inv.status !== "PENDING") return false;
    if (filter === "OVERDUE" && inv.status !== "OVERDUE") return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        inv.id.toLowerCase().includes(q) ||
        (inv.display_id && inv.display_id.toLowerCase().includes(q)) ||
        (inv.client_name && inv.client_name.toLowerCase().includes(q)) ||
        (inv.description && inv.description.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const totalSettled = invoices
    .filter((i) => i.status === "PAID")
    .reduce((acc, i) => acc + Number(i.amount_usd || 0), 0);
  const pendingCount = invoices.filter((i) => i.status === "PENDING").length;

  return (
    <div className="space-y-8 pb-16 w-full min-w-0">
      {/* ===================================================================
          DASHBOARD HEADER
          =================================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6 min-w-0">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Account:</span>
            <code className="text-slate-800 font-mono font-medium">{freelancerId}</code>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Invoices
          </h1>
          <p className="text-sm text-slate-500">
            Track client invoices and payments received in USDC.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href="/api/export?freelancerId=settle-freelancer.testnet"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-medium transition-colors shadow-2xs"
          >
            <Download className="w-4 h-4 text-slate-400" />
            <span>Export CSV</span>
          </a>

          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold transition-colors shadow-sm active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" />
            <span>New invoice</span>
          </button>
        </div>
      </div>

      {/* ===================================================================
          METRICS CARDS (CLEAN, HARMONIOUS, ZERO NOISE)
          =================================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 min-w-0">
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-1">
          <span className="text-xs font-medium text-slate-500 block">
            Total received
          </span>
          <div className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-slate-900">
            ${totalSettled.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <span className="text-xs text-slate-500 block pt-1">
            Paid directly in USDC
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-1">
          <span className="text-xs font-medium text-slate-500 block">
            Invoices paid
          </span>
          <div className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-slate-900">
            {invoices.filter((i) => i.status === "PAID").length}{" "}
            <span className="text-sm font-normal text-slate-400">of {invoices.length} total</span>
          </div>
          <span className="text-xs text-slate-500 block pt-1">
            {pendingCount} awaiting payment
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-1">
          <span className="text-xs font-medium text-slate-500 block">
            Fees charged to you
          </span>
          <div className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-slate-900">
            $0.00
          </div>
          <span className="text-xs text-slate-500 block pt-1">
            All network costs covered for you
          </span>
        </div>
      </div>

      {/* ===================================================================
          TOOLBAR: FILTERS & SEARCH (NO HEAVY PILLS)
          =================================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
        {/* Simple Text Tabs */}
        <div className="flex items-center gap-1 border-b border-slate-200 pb-1 sm:pb-0 sm:border-0">
          {["ALL", "PAID", "PENDING", "OVERDUE"].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                filter === f
                  ? "bg-slate-900 text-white font-semibold"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              {f === "ALL" ? `All (${invoices.length})` : f.charAt(0) + f.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by client or item..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg bg-white border border-slate-200 pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-400 shadow-2xs"
          />
        </div>
      </div>

      {/* ===================================================================
          MOBILE VIEW (< 640px): CLEAN CARDS (NO PILLS, NO HORIZONTAL OVERFLOW)
          =================================================================== */}
      <div className="block sm:hidden space-y-3 min-w-0">
        {filteredInvoices.map((inv) => (
          <div
            key={inv.id}
            className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 min-w-0 shadow-2xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold text-slate-900">
                {inv.display_id || inv.id.substring(0, 10)}
              </span>

              {/* Status without pills */}
              <div>
                {inv.status === "PAID" ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                    Paid
                  </span>
                ) : inv.status === "OVERDUE" ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
                    Overdue
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    Pending
                  </span>
                )}
              </div>
            </div>

            <div>
              <p className="font-semibold text-sm text-slate-900 truncate">{inv.client_name}</p>
              <p className="text-xs text-slate-500 truncate">{inv.description}</p>
            </div>

            <div className="flex items-baseline justify-between pt-2 border-t border-slate-100 text-xs">
              <span className="text-slate-400">Due: {inv.due_date}</span>
              <span className="font-mono font-bold text-sm text-slate-900">
                ${Number(inv.amount_usd).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                onClick={() => copyLink(inv.id)}
                className="px-2.5 py-1 text-xs border border-slate-200 rounded-md text-slate-700 hover:bg-slate-50"
              >
                {copiedId === inv.id ? "Copied" : "Copy link"}
              </button>
              <Link
                href={`/invoice/${inv.id}`}
                className="px-3 py-1 text-xs font-medium bg-slate-900 text-white rounded-md hover:bg-slate-800"
              >
                View
              </Link>
            </div>
          </div>
        ))}
      </div>

      {/* ===================================================================
          DESKTOP VIEW (>= 640px): CLEAN TABLE (NO PILLS)
          =================================================================== */}
      <div className="hidden sm:block rounded-xl border border-slate-200 bg-white overflow-hidden min-w-0 shadow-2xs">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/75 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-5">Invoice</th>
                <th className="py-3 px-5">Client & Service</th>
                <th className="py-3 px-5 whitespace-nowrap">Due Date</th>
                <th className="py-3 px-5 text-right whitespace-nowrap">Amount</th>
                <th className="py-3 px-5 text-center">Status</th>
                <th className="py-3 px-5">Receipt</th>
                <th className="py-3 px-5 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredInvoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3.5 px-5 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
                    <Link href={`/invoice/${inv.id}`} className="hover:underline">
                      {inv.display_id || inv.id.substring(0, 10)}
                    </Link>
                  </td>
                  <td className="py-3.5 px-5 min-w-[200px]">
                    <p className="font-semibold text-slate-900">{inv.client_name}</p>
                    <p className="text-xs text-slate-500 truncate max-w-xs">{inv.description}</p>
                  </td>
                  <td className="py-3.5 px-5 text-xs text-slate-500 whitespace-nowrap">
                    {inv.due_date}
                  </td>
                  <td className="py-3.5 px-5 font-mono font-bold text-right text-slate-900 whitespace-nowrap">
                    ${Number(inv.amount_usd).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  
                  {/* Status Indicator (NO pills) */}
                  <td className="py-3.5 px-5 text-center whitespace-nowrap">
                    {inv.status === "PAID" ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                        Paid
                      </span>
                    ) : inv.status === "OVERDUE" ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
                        Overdue
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                        Pending
                      </span>
                    )}
                  </td>

                  <td className="py-3.5 px-5 font-mono text-xs whitespace-nowrap">
                    {inv.near_tx_hash ? (
                      <a
                        href={`https://testnet.nearblocks.io/txns/${inv.near_tx_hash}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-slate-600 hover:text-slate-900 hover:underline inline-flex items-center gap-1"
                      >
                        <span>{inv.near_tx_hash.substring(0, 8)}...</span>
                        <ExternalLink className="w-3 h-3 text-slate-400" />
                      </a>
                    ) : (
                      <span className="text-slate-400 text-xs">Awaiting payment</span>
                    )}
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap space-x-1.5">
                    <button
                      onClick={() => copyLink(inv.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-slate-200 rounded-md text-slate-700 hover:bg-slate-50 transition-colors"
                      title="Copy payment link"
                    >
                      {copiedId === inv.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <span>Copy link</span>
                      )}
                    </button>
                    <Link
                      href={`/invoice/${inv.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white rounded-md transition-colors"
                    >
                      <span>View</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ===================================================================
          CREATE INVOICE MODAL (PLAIN ENGLISH, CLEAN)
          =================================================================== */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/30 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white max-w-lg w-full p-6 sm:p-7 rounded-2xl shadow-xl space-y-5 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Create new invoice
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Generate a payment link to send to your client.
                </p>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="w-7 h-7 rounded-md border border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center text-xs font-semibold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 text-xs sm:text-sm">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700">
                  Your business or name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Alex Rivera Design"
                  value={formData.freelancerName}
                  onChange={(e) => setFormData({ ...formData, freelancerName: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-slate-400"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700">
                  Client company name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Acme Corporation"
                  value={formData.clientName}
                  onChange={(e) => setFormData({ ...formData, clientName: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-slate-400"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700">
                  Description of work
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Web design & brand guidelines"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-slate-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700">
                    Amount (USD)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="10.00"
                    max="500.00"
                    required
                    value={formData.amountUsd}
                    onChange={(e) => setFormData({ ...formData, amountUsd: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                  <span className="text-[11px] text-slate-400">Min $10 &bull; Max $500</span>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700">
                    Due date
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
                >
                  {creating ? "Creating invoice..." : "Generate invoice"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
