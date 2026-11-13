import { DM_Sans, JetBrains_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { QuietHeader } from "@/components/QuietHeader";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

export const metadata = {
  title: "Settle — Invoicing for Freelancers",
  description: "Bill clients in USD and receive payments in USDC directly to your wallet with zero transaction fees.",
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full scroll-smooth">
      <body
        className={`${dmSans.variable} ${jetbrainsMono.variable} ${instrumentSerif.variable} min-h-full web3-ambient-bg text-slate-900 font-sans antialiased flex flex-col`}
      >
        <QuietHeader />

        {/* Main Content Area */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 min-w-0">
          {children}
        </main>

        {/* Clean Footer */}
        <footer className="border-t border-slate-200 bg-white py-8 text-xs text-slate-500 mt-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-slate-900">Settle</span>
                <span className="text-slate-400">&bull;</span>
                <span>Crypto invoicing for freelancers</span>
              </div>
              <p className="text-slate-500">
                Receive payments in USDC directly to your wallet.
              </p>
            </div>

            <div className="flex items-center gap-4 text-xs text-slate-500">
              <a
                href="/app"
                className="hover:text-slate-900 transition-colors"
              >
                Invoices
              </a>
              <span>&bull;</span>
              <a
                href="/invoice/inv_1793908554081_f228b7"
                className="hover:text-slate-900 transition-colors"
              >
                Sample checkout
              </a>
              <span>&bull;</span>
              <a
                href="https://testnet.nearblocks.io"
                target="_blank"
                rel="noreferrer"
                className="hover:text-slate-900 transition-colors"
              >
                Blockchain explorer
              </a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
