"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { NearWalletSignIn } from "./NearWalletSignIn";

export function QuietHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm transition-all duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between min-w-0">
        
        {/* Brand Logo & Name */}
        <Link href="/" className="flex items-center space-x-2.5 group min-w-0">
          <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center text-white font-mono font-bold text-sm shadow-sm transition-transform group-hover:scale-105">
            <span>S</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-sans font-bold text-base tracking-tight text-slate-900 leading-none">
              Settle
            </span>
            <span className="text-[11px] text-slate-500 mt-0.5 hidden sm:inline-block">
              Crypto invoicing for freelancers
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center space-x-1 lg:space-x-2 text-sm font-medium text-slate-600">
          <Link
            href="/"
            className="hover:text-slate-900 hover:bg-slate-100/70 transition-colors px-3 py-2 rounded-lg"
          >
            How it works
          </Link>
          <Link
            href="/app"
            className="hover:text-slate-900 hover:bg-slate-100/70 transition-colors px-3 py-2 rounded-lg"
          >
            Invoices
          </Link>
          <Link
            href="/invoice/inv_1793908554081_f228b7"
            className="hover:text-slate-900 hover:bg-slate-100/70 transition-colors px-3 py-2 rounded-lg"
          >
            Sample checkout
          </Link>

          <div className="h-4 w-px bg-slate-200 mx-2" />

          {/* Wallet Sign In */}
          <NearWalletSignIn />

          {/* Action CTA */}
          <Link
            href="/app"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white hover:bg-slate-800 text-sm font-medium transition-colors shadow-sm active:scale-[0.98]"
          >
            <span>Open App</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-white" />
          </Link>
        </nav>

        {/* Mobile Menu Button */}
        <div className="flex md:hidden items-center gap-2">
          <Link
            href="/app"
            className="inline-flex items-center px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
          >
            App
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3 shadow-lg">
          <div className="pb-3 border-b border-slate-100">
            <NearWalletSignIn />
          </div>
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm font-medium text-slate-800 hover:text-slate-900 py-1.5"
          >
            How it works
          </Link>
          <Link
            href="/app"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm font-medium text-slate-800 hover:text-slate-900 py-1.5"
          >
            Invoices & Dashboard
          </Link>
          <Link
            href="/invoice/inv_1793908554081_f228b7"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm font-medium text-slate-800 hover:text-slate-900 py-1.5"
          >
            Sample checkout
          </Link>
          <div className="pt-2">
            <Link
              href="/app"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold shadow-sm"
            >
              <span>Go to Invoices</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
