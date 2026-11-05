import "./globals.css";

export const metadata = {
  title: "Settle — Cross-Chain Invoicing for Freelancers",
  description: "Bill clients in USD across any chain. Settle automatically in USDC on NEAR with gasless meta transactions.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full bg-[#090A0F] text-[#F3F4F6] font-sans antialiased selection:bg-emerald-500/20 selection:text-emerald-300 flex flex-col">
        {/* Top Navigation Bar */}
        <header className="border-b border-white/[0.08] bg-[#0E1017]/80 backdrop-blur-md sticky top-0 z-50">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
            {/* Logo and Brand */}
            <a href="/" className="flex items-center space-x-3 group">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white font-bold text-base shadow-sm ring-1 ring-emerald-400/30">
                S
              </div>
              <div className="flex items-center gap-2.5">
                <span className="font-semibold text-white text-lg tracking-tight group-hover:text-emerald-400 transition">
                  Settle
                </span>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 text-[11px] font-medium tracking-wide bg-emerald-500/10 text-emerald-400 rounded-full border border-emerald-500/20">
                  NEAR Testnet
                </span>
              </div>
            </a>

            {/* Navigation & Action Links */}
            <div className="flex items-center space-x-3 sm:space-x-4">
              <a
                href="/"
                className="text-xs sm:text-sm text-zinc-400 hover:text-white transition px-2 py-1"
              >
                Invoices
              </a>
              <a
                href="/invoices/new"
                className="text-xs sm:text-sm text-zinc-400 hover:text-white transition px-2 py-1"
              >
                Create
              </a>
              <div className="h-4 w-px bg-white/10 mx-1 hidden sm:block" />
              <a
                href="/api/export?freelancerId=settle-freelancer.testnet"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-zinc-300 hover:text-white font-medium text-xs transition shadow-sm"
              >
                <svg className="w-3.5 h-3.5 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                <span>Export CSV</span>
              </a>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
          {children}
        </main>

        {/* Global Footer */}
        <footer className="border-t border-white/[0.06] bg-[#090A0F] py-6 text-center text-xs text-zinc-500">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p>
              Settle &mdash; Built for NEAR Hackathon (Track 08: Real-World Money). Note: Seeded demo invoices and client company names are fictional simulation records.
            </p>
            <div className="flex items-center gap-4 text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Registry: <code className="text-zinc-300">settle-contract.testnet</code>
              </span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
