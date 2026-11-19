"use client";

import React, { useState } from "react";
import { api } from "@/lib/api";
import { Contract } from "@/types";
import {
  X,
  AlertTriangle,
  Loader2,
  ShieldAlert,
} from "lucide-react";

interface DisputeModalProps {
  isOpen: boolean;
  contract: Contract | null;
  onClose: () => void;
  onSuccess: (updatedContract: Contract) => void;
}

export function DisputeModal({
  isOpen,
  contract,
  onClose,
  onSuccess,
}: DisputeModalProps) {
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !contract) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError("Please describe the dispute reason in detail.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const updated = await api<Contract>(`/contracts/${contract.id}/dispute`, {
        method: "POST",
        body: { reason: reason.trim() },
      });

      onSuccess(updated);
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to raise dispute.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-surface rounded-2xl border border-border max-w-md w-full p-6 shadow-xl relative overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-status-disputed flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-primary tracking-display">
                Raise Escrow Dispute
              </h2>
              <span className="text-xs text-secondary font-mono">
                Contract #{contract.id}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-secondary hover:text-primary hover:bg-zinc-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-status-disputed text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="p-3 rounded-lg bg-zinc-50 border border-border text-xs space-y-1">
            <div className="text-secondary">Secured Escrow Vault</div>
            <div className="font-mono font-bold text-primary font-tabular text-sm">
              ₹{contract.amount_inr.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-zinc-500">
              Disputing will freeze the funds in escrow and transfer review to the Admin Resolution Desk.
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1.5">
              Specific Reason for Non-Approval
            </label>
            <textarea
              rows={4}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Deliverable missing high-resolution SVG exports and captions were not timed accurately according to milestone #2."
              className="w-full p-3 bg-surface border border-border rounded-lg text-xs text-primary placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-cobalt/20 focus:border-cobalt transition-colors resize-none leading-relaxed"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-border bg-surface text-secondary hover:text-primary text-xs font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-status-disputed hover:bg-red-700 text-white text-xs font-semibold transition-colors shadow-sm flex items-center gap-1.5 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5" />
              )}
              <span>Submit to Admin Mediation</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
