"use client";

import React, { useState } from "react";
import { api } from "@/lib/api";
import { Milestone } from "@/types";
import { X, AlertTriangle, Loader2, ShieldAlert, Sparkles } from "lucide-react";

interface DisputeModalProps {
  isOpen: boolean;
  milestone: Milestone | null;
  contractTitle?: string;
  onClose: () => void;
  onSuccess: (updatedMilestone: Milestone) => void;
}

export function DisputeModal({
  isOpen,
  milestone,
  contractTitle,
  onClose,
  onSuccess,
}: DisputeModalProps) {
  const [reason, setReason] = useState("");
  const [freelancerNote, setFreelancerNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !milestone) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError("Please describe the specific issue or unmet criterion.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const updated = await api<Milestone>(`/milestones/${milestone.id}/dispute`, {
        method: "POST",
        body: {
          reason: reason.trim(),
          freelancer_response: freelancerNote.trim() || undefined,
        },
      });
      setReason("");
      setFreelancerNote("");
      onSuccess(updated);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to raise dispute.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-surface rounded-2xl border border-border max-w-md w-full p-6 shadow-xl relative overflow-hidden">
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-status-disputed flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-primary tracking-display">
                Raise Milestone Dispute
              </h2>
              <span className="text-xs text-secondary font-mono">
                {milestone.title}
              </span>
            </div>
          </div>
          <button
            type="button"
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
            {contractTitle && (
              <div className="font-semibold text-primary">{contractTitle}</div>
            )}
            <div className="text-secondary">Locked in Paytm Reserve Pay</div>
            <div className="font-mono font-bold text-primary font-tabular text-sm">
              ₹{milestone.amount_inr.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-paytm-navy flex items-center gap-1 pt-1">
              <Sparkles className="w-3 h-3 text-paytm-cyan shrink-0" />
              <span>
                Gemini AI Co-Judge will automatically review the audit report & suggest a 0–100% split for the Dispute Desk.
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1.5">
              Client Complaint / Unmet Criteria
            </label>
            <textarea
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Mobile layout breaks on 375px viewport and checkout button is unlinked."
              className="w-full p-3 bg-surface border border-border rounded-lg text-xs text-primary placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-paytm-cyan/30 focus:border-paytm-navy transition-colors resize-none leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1.5">
              Optional Freelancer Context (for demo)
            </label>
            <input
              type="text"
              value={freelancerNote}
              onChange={(e) => setFreelancerNote(e.target.value)}
              placeholder="Optional freelancer statement for the AI Co-Judge..."
              className="w-full px-3 py-2 bg-surface border border-border rounded-lg text-xs text-primary placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-paytm-cyan/30 focus:border-paytm-navy transition-colors"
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
              className="px-4 py-2 rounded-lg bg-status-disputed hover:bg-red-700 text-white text-xs font-semibold transition-colors shadow-sm flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Running AI Co-Judge...</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Escalate to Dispute Desk</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
