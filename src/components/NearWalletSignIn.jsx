"use client";

import React, { useState } from "react";
import { LogIn, LogOut, RefreshCw } from "lucide-react";

export function NearWalletSignIn() {
  const [account, setAccount] = useState(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState(null);

  const handleConnect = async (walletType = "meteor") => {
    setConnecting(true);
    setError(null);
    try {
      const chalRes = await fetch("/api/auth/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ walletType })
      });

      if (!chalRes.ok) {
        throw new Error("Unable to connect wallet. Please try again.");
      }
      const challenge = await chalRes.json();
      console.log("[Wallet] Connected with challenge:", challenge);

      setAccount("sarah-designer.near");
    } catch (err) {
      setError(err.message);
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnect = () => {
    setAccount(null);
  };

  if (account) {
    return (
      <div className="flex items-center gap-1.5">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-mono text-slate-800">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span>{account}</span>
        </div>
        <button
          onClick={handleDisconnect}
          className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors"
          title="Disconnect wallet"
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => handleConnect("meteor")}
        disabled={connecting}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors shadow-2xs"
      >
        {connecting ? (
          <>
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-slate-400" />
            <span>Connecting...</span>
          </>
        ) : (
          <>
            <LogIn className="w-3.5 h-3.5 text-slate-400" />
            <span>Sign in with wallet</span>
          </>
        )}
      </button>
      {error && (
        <div className="absolute right-0 top-full mt-1.5 p-2 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 whitespace-nowrap z-50">
          {error}
        </div>
      )}
    </div>
  );
}
