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
      {/* Metric 1: Available Balance */}
      <div className="rounded-xl border border-border bg-surface p-5 sm:p-6 shadow-sm relative overflow-hidden flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between text-xs text-secondary font-medium">
            <span className="uppercase tracking-wider text-[11px]">Available Vault Balance</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-status-verified flex items-center justify-center">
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
          <span className="text-[11px] text-secondary">Ready for instant escrow lock</span>
          <button
            type="button"
            onClick={onOpenAddFunds}
            className="inline-flex items-center gap-1 text-xs font-semibold text-cobalt hover:text-cobalt-hover transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Top Up</span>
          </button>
        </div>
      </div>

      {/* Metric 2: Escrow Locked */}
      <div className="rounded-xl border border-border bg-surface p-5 sm:p-6 shadow-sm relative overflow-hidden flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between text-xs text-secondary font-medium">
            <span className="uppercase tracking-wider text-[11px]">Locked in Escrow</span>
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
          <span className="text-[11px] text-secondary">Secured in active milestone vaults</span>
          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-status-escrow">
            ● Active Vaults
          </span>
        </div>
      </div>

      {/* Metric 3: Total Earned */}
      <div className="rounded-xl border border-border bg-surface p-5 sm:p-6 shadow-sm relative overflow-hidden flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between text-xs text-secondary font-medium">
            <span className="uppercase tracking-wider text-[11px]">Total Settled Payouts</span>
            <div className="w-7 h-7 rounded-lg bg-blue-50 text-cobalt flex items-center justify-center">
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
          <span className="text-[11px] text-secondary">Completed freelance payouts</span>
          <span className="text-[11px] font-mono text-status-verified font-medium">
            0% Fees Deducted
          </span>
        </div>
      </div>
    </div>
  );
}
