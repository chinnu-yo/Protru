import React from "react";
import { Wallet, Lock, TrendingUp, Plus } from "lucide-react";

interface WalletStripProps {
  availableBalance: number;
  escrowLocked: number;
  totalEarned?: number;
  onOpenAddFunds: () => void;
}

export function WalletStrip({
  availableBalance,
  escrowLocked,
  totalEarned = 0,
  onOpenAddFunds,
}: WalletStripProps) {
  const formatINR = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val || 0);
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {/* Metric 1: Paytm Wallet (PPI) Balance */}
      <div className="rounded-xl border border-border bg-surface p-5 sm:p-6 shadow-sm relative overflow-hidden flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between text-xs text-secondary font-medium">
            <span className="uppercase tracking-wider text-[11px]">
              Paytm Wallet (PPI) Balance
            </span>
            <div className="w-7 h-7 rounded-lg bg-[#E0F7FE] text-paytm-navy flex items-center justify-center">
              <Wallet className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1">
            <span className="text-xl text-secondary font-mono">₹</span>
            <span className="font-mono font-bold text-3xl sm:text-4xl text-primary font-tabular tracking-tight">
              {formatINR(availableBalance)}
            </span>
          </div>
        </div>
        <div className="mt-4 pt-3 border-t border-border flex items-center justify-between">
          <span className="text-[11px] text-secondary">Ready for UPI Reserve Pay lock</span>
          <button
            type="button"
            onClick={onOpenAddFunds}
            className="inline-flex items-center gap-1 text-xs font-semibold text-paytm-navy hover:text-paytm-cyan transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Load Wallet</span>
          </button>
        </div>
      </div>

      {/* Metric 2: Locked in UPI Reserve Pay */}
      <div className="rounded-xl border border-border bg-surface p-5 sm:p-6 shadow-sm relative overflow-hidden flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between text-xs text-secondary font-medium">
            <span className="uppercase tracking-wider text-[11px]">
              UPI Reserve Pay Locked
            </span>
            <div className="w-7 h-7 rounded-lg bg-amber-50 text-status-escrow flex items-center justify-center">
              <Lock className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1">
            <span className="text-xl text-secondary font-mono">₹</span>
            <span className="font-mono font-bold text-3xl sm:text-4xl text-primary font-tabular tracking-tight">
              {formatINR(escrowLocked)}
            </span>
          </div>
        </div>
        <div className="mt-4 pt-3 border-t border-border flex items-center justify-between">
          <span className="text-[11px] text-secondary">Held in AI-verified milestones</span>
          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-paytm-navy font-medium">
            ● SafePay Reserve
          </span>
        </div>
      </div>

      {/* Metric 3: Total Settled Payouts */}
      <div className="rounded-xl border border-border bg-surface p-5 sm:p-6 shadow-sm relative overflow-hidden flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between text-xs text-secondary font-medium">
            <span className="uppercase tracking-wider text-[11px]">
              Total Settled Payouts
            </span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-status-verified flex items-center justify-center">
              <TrendingUp className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1">
            <span className="text-xl text-secondary font-mono">₹</span>
            <span className="font-mono font-bold text-3xl sm:text-4xl text-primary font-tabular tracking-tight">
              {formatINR(totalEarned)}
            </span>
          </div>
        </div>
        <div className="mt-4 pt-3 border-t border-border flex items-center justify-between">
          <span className="text-[11px] text-secondary">Credited to Paytm Wallet</span>
          <span className="text-[11px] font-mono text-status-verified font-medium">
            0% Commission
          </span>
        </div>
      </div>
    </div>
  );
}
