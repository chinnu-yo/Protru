"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { Dispute } from "@/types";
import { Navbar } from "@/components/ui/Navbar";
import {
  ShieldAlert,
  Scale,
  ArrowLeft,
  CheckCircle2,
  RefreshCw,
  AlertTriangle,
  User,
  DollarSign,
  Loader2,
  ShieldCheck,
  Check,
  X,
} from "lucide-react";

export default function AdminDisputeDesk() {
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(
    null
  );

  const fetchDisputes = useCallback(async () => {
    try {
      const data = await api<Dispute[]>("/admin/disputes").catch(() => []);
      setDisputes(data || []);
    } catch (err: unknown) {
      console.error("Failed to load disputes:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDisputes();
  }, [fetchDisputes]);

  const handleResolve = async (disputeId: number, winner: "freelancer" | "buyer") => {
    const confirmation = window.confirm(
      `Are you sure you want to resolve Contract #${disputeId} in favor of the ${winner.toUpperCase()}? This will immediately unlock and transfer the escrow funds.`
    );
    if (!confirmation) return;

    setActionLoading(disputeId);
    setMessage(null);

    try {
      await api(`/admin/disputes/${disputeId}/resolve`, {
        method: "POST",
        body: { winner },
      });

      setMessage({
        text: `Contract #${disputeId} resolved successfully. Funds awarded to ${winner.toUpperCase()}.`,
        type: "success",
      });
      await fetchDisputes();
    } catch (err: unknown) {
      setMessage({
        text: err instanceof Error ? err.message : "Resolution action failed.",
        type: "error",
      });
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-primary flex flex-col selection:bg-cobalt selection:text-white">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-8">
        {/* Navigation Breadcrumb & Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
          <div>
            <div className="flex items-center gap-2 text-xs text-secondary mb-1">
              <Link
                href="/dashboard"
                className="hover:text-primary transition-colors flex items-center gap-1 font-medium"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return to Dashboard</span>
              </Link>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-rose-50 text-status-disputed flex items-center justify-center">
                <Scale className="w-4 h-4" />
              </div>
              <h1 className="font-display font-bold text-2xl sm:text-3xl text-primary tracking-display">
                Dispute Resolution Desk
              </h1>
            </div>
            <p className="mt-1 text-xs text-secondary">
              Neutral protocol arbitration desk. Inspect disputed milestones and enforce final settlement.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setRefreshing(true);
                fetchDisputes();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border bg-surface hover:bg-zinc-50 text-xs font-medium text-secondary hover:text-primary transition-colors shadow-sm"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-cobalt" : ""}`} />
              <span>Refresh Queue</span>
            </button>
          </div>
        </div>

        {/* Global Feedback Banner */}
        {message && (
          <div
            className={`p-4 rounded-xl border text-xs flex items-center gap-3 animate-in fade-in duration-150 ${
              message.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-status-verified"
                : "bg-rose-50 border-rose-200 text-status-disputed"
            }`}
          >
            {message.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span className="font-semibold">{message.text}</span>
          </div>
        )}

        {/* Live Queue Overview Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-border bg-surface p-5 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
              Disputed Escrows
            </span>
            <div className="mt-2 font-mono font-bold text-3xl text-primary font-tabular">
              {disputes.length}
            </div>
            <span className="text-[11px] text-secondary mt-1 block">
              Awaiting impartial determination
            </span>
          </div>

          <div className="rounded-xl border border-border bg-surface p-5 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
              Total Contested Value
            </span>
            <div className="mt-2 font-mono font-bold text-3xl text-status-disputed font-tabular">
              ₹
              {disputes
                .reduce((acc, curr) => acc + (curr.amount_inr || 0), 0)
                .toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </div>
            <span className="text-[11px] text-secondary mt-1 block">
              100% frozen in escrow ledger
            </span>
          </div>

          <div className="rounded-xl border border-border bg-surface p-5 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
              Resolution Time Target
            </span>
            <div className="mt-2 font-mono font-bold text-3xl text-cobalt font-tabular">
              &lt; 24h
            </div>
            <span className="text-[11px] text-secondary mt-1 block">
              Deterministic single-trigger payouts
            </span>
          </div>
        </div>

        {/* Disputes Queue List */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-primary tracking-display">
              Active Contested Contracts ({disputes.length})
            </h2>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-border bg-surface p-12 text-center text-secondary">
              <Loader2 className="w-6 h-6 animate-spin text-cobalt mx-auto mb-2" />
              <span className="text-xs font-mono">Loading disputed contracts...</span>
            </div>
          ) : disputes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-surface p-16 text-center max-w-xl mx-auto space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-status-verified flex items-center justify-center mx-auto">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="font-display font-bold text-lg text-primary tracking-display">
                Dispute Queue Empty
              </h3>
              <p className="text-xs text-secondary leading-relaxed max-w-md mx-auto">
                All escrow milestones are either smoothly releasing or in active development. When a client or freelancer raises a dispute, it will appear here with full evidence.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {disputes.map((dispute) => (
                <div
                  key={dispute.id}
                  className="rounded-xl border border-border bg-surface shadow-sm overflow-hidden"
                >
                  <div className="p-6">
                    {/* Header */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 border border-border">
                          #PRT-{dispute.id}
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FEE2E2] text-[#DC2626] border border-rose-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]" />
                          Disputed Escrow
                        </span>
                      </div>

                      <div className="text-right">
                        <span className="text-[11px] text-secondary uppercase font-semibold tracking-wider block">
                          Locked Vault Amount
                        </span>
                        <span className="font-mono font-bold text-2xl text-primary font-tabular">
                          ₹{dispute.amount_inr.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>

                    {/* Body */}
                    <div className="pt-4 space-y-4">
                      <div>
                        <h3 className="font-display font-bold text-lg text-primary tracking-display">
                          {dispute.title}
                        </h3>
                      </div>

                      {/* Counterparty Handle Grid */}
                      <div className="grid grid-cols-2 gap-4 p-3.5 rounded-lg bg-zinc-50 border border-border text-xs">
                        <div>
                          <span className="text-secondary font-medium">Claimant / Client</span>
                          <div className="font-mono font-semibold text-primary mt-0.5 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-cobalt" />
                            @{dispute.buyer_username}
                          </div>
                        </div>
                        <div>
                          <span className="text-secondary font-medium">Respondent / Freelancer</span>
                          <div className="font-mono font-semibold text-primary mt-0.5 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-status-verified" />
                            @{dispute.freelancer_username}
                          </div>
                        </div>
                      </div>

                      {/* Dispute Stated Reason */}
                      <div className="p-4 rounded-lg bg-rose-50/70 border border-rose-200">
                        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-status-disputed mb-1.5">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Filed Dispute Ground</span>
                        </div>
                        <p className="text-xs text-rose-950 font-normal leading-relaxed">
                          {dispute.dispute_reason || "No explicit reason specified by claimant."}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Adjudication Action Footer */}
                  <div className="px-6 py-4 bg-zinc-50 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="text-xs text-secondary flex items-center gap-2">
                      <Scale className="w-4 h-4 text-zinc-400" />
                      <span>Select deterministic resolution. Irrevocable upon trigger.</span>
                    </div>

                    <div className="flex items-center gap-3 w-full sm:w-auto">
                      {/* Resolution Button 1: Award Freelancer */}
                      <button
                        type="button"
                        disabled={actionLoading === dispute.id}
                        onClick={() => handleResolve(dispute.id, "freelancer")}
                        className="flex-1 sm:flex-none px-4 py-2 rounded-lg bg-status-verified hover:bg-emerald-700 text-white text-xs font-semibold transition-colors shadow-sm flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                      >
                        {actionLoading === dispute.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                        <span>Award Freelancer (@{dispute.freelancer_username})</span>
                      </button>

                      {/* Resolution Button 2: Refund Buyer */}
                      <button
                        type="button"
                        disabled={actionLoading === dispute.id}
                        onClick={() => handleResolve(dispute.id, "buyer")}
                        className="flex-1 sm:flex-none px-4 py-2 rounded-lg bg-surface border border-border hover:bg-zinc-100 text-primary text-xs font-semibold transition-colors shadow-sm flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                      >
                        {actionLoading === dispute.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <X className="w-3.5 h-3.5" />
                        )}
                        <span>Refund Client (@{dispute.buyer_username})</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
