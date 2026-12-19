"use client";

import React, { useState } from "react";
import { api } from "@/lib/api";
import { PaytmTopupResponse } from "@/types";
import {
  X,
  Wallet,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Smartphone,
} from "lucide-react";

interface AddFundsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newBalance: number) => void;
  userEmail?: string;
  userName?: string;
}

export function AddFundsModal({
  isOpen,
  onClose,
  onSuccess,
  userName = "protru_user",
}: AddFundsModalProps) {
  const [amount, setAmount] = useState<number>(5000);
  const [channel, setChannel] = useState<"UPI Reserve Pay" | "Paytm Wallet (PPI)">(
    "UPI Reserve Pay"
  );
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<PaytmTopupResponse | null>(null);

  if (!isOpen) return null;

  const quickPicks = [2500, 5000, 12000, 25000, 50000];

  const handlePaytmLoad = async () => {
    if (amount <= 0) {
      setError("Please specify a valid INR amount.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await api<PaytmTopupResponse>("/wallet/paytm-topup", {
        method: "POST",
        body: { amount_inr: amount, payment_method: channel },
      });
      setReceipt(data);
      onSuccess(data.new_balance);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to simulate Paytm Wallet load."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResetAndClose = () => {
    setReceipt(null);
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-surface rounded-2xl border border-border max-w-md w-full p-6 shadow-xl relative overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-paytm-navy text-white flex items-center justify-center">
              <Wallet className="w-4 h-4 text-paytm-cyan" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-primary tracking-display">
                Paytm Wallet & UPI Reserve Pay
              </h2>
              <span className="text-xs text-secondary">
                Simulated SafePay Ledger Deposit · @{userName}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            className="p-1 rounded-lg text-secondary hover:text-primary hover:bg-zinc-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {receipt ? (
          <div className="mt-5 space-y-4">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
              <div className="flex items-center gap-2 text-status-verified font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5" />
                <span>₹{amount.toLocaleString("en-IN")} Loaded to Paytm SafePay</span>
              </div>
              <div className="text-xs text-emerald-900 space-y-1 font-mono">
                <div>Channel: {receipt.channel}</div>
                <div>Reference ID: {receipt.paytm_ref_id}</div>
                <div>
                  Updated Wallet Balance: ₹
                  {receipt.new_balance.toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                  })}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleResetAndClose}
              className="w-full py-3 rounded-xl bg-paytm-navy hover:bg-paytm-navy-hover text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              Return to Escrow Workspace
            </button>
          </div>
        ) : (
          <>
            {error && (
              <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-status-disputed text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="flex-1">{error}</div>
              </div>
            )}

            {/* Channel Selector */}
            <div className="mt-5 space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-secondary">
                Funding Rail (Simulated)
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(["UPI Reserve Pay", "Paytm Wallet (PPI)"] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setChannel(opt)}
                    className={`p-2.5 rounded-xl border text-left text-xs transition-all cursor-pointer flex items-center gap-2 ${
                      channel === opt
                        ? "border-paytm-navy bg-[#E0F7FE]/50 text-paytm-navy font-semibold"
                        : "border-border bg-surface text-secondary hover:border-zinc-300"
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5 shrink-0" />
                    <span>{opt}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Amount Input */}
            <div className="mt-5 space-y-3">
              <label className="block text-xs font-semibold uppercase tracking-wider text-secondary">
                Load Amount (INR)
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-secondary font-mono font-bold text-lg">
                  ₹
                </div>
                <input
                  type="number"
                  min="100"
                  step="100"
                  value={amount || ""}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  placeholder="5000"
                  className="w-full pl-9 pr-4 py-3 bg-surface border border-border rounded-xl text-xl font-mono font-bold text-primary font-tabular focus:outline-none focus:ring-2 focus:ring-paytm-cyan/30 focus:border-paytm-navy transition-colors"
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {quickPicks.map((pick) => (
                  <button
                    key={pick}
                    type="button"
                    onClick={() => setAmount(pick)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-colors border cursor-pointer ${
                      amount === pick
                        ? "bg-paytm-navy text-white border-paytm-navy"
                        : "bg-surface border-border text-secondary hover:bg-zinc-50 hover:text-primary"
                    }`}
                  >
                    +₹{pick.toLocaleString("en-IN")}
                  </button>
                ))}
              </div>
            </div>

            {/* Trust Strip */}
            <div className="mt-6 p-3 rounded-lg bg-zinc-50 border border-border flex items-center justify-between text-xs text-secondary">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-paytm-cyan" />
                <span>Paytm SafePay Simulated Ledger Lock</span>
              </div>
              <span className="font-mono text-[10px] bg-[#E0F7FE] px-1.5 py-0.5 rounded text-paytm-navy font-semibold">
                LOCAL SQLITE
              </span>
            </div>

            {/* Action Button */}
            <div className="mt-6">
              <button
                type="button"
                onClick={handlePaytmLoad}
                disabled={loading || amount <= 0}
                className="w-full py-3.5 px-4 rounded-xl bg-paytm-navy hover:bg-paytm-navy-hover text-white font-semibold text-sm transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-paytm-cyan" />
                    <span>Authorizing {channel}...</span>
                  </>
                ) : (
                  <>
                    <Wallet className="w-4 h-4 text-paytm-cyan" />
                    <span>
                      Load ₹{amount.toLocaleString("en-IN")} via {channel}
                    </span>
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
