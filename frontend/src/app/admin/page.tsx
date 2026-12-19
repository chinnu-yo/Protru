"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { clearAuth, getToken, getUser } from "@/lib/auth";
import { DisputeItem, User } from "@/types";
import { Navbar } from "@/components/ui/Navbar";
import {
  Scale,
  ArrowLeft,
  CheckCircle2,
  RefreshCw,
  AlertTriangle,
  Loader2,
  ShieldCheck,
  ShieldAlert,
  LogOut,
  Sparkles,
  FileText,
  Link2,
  ExternalLink,
  Check,
  X,
} from "lucide-react";

export default function AdminDisputeDesk() {
  const router = useRouter();
  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [accessState, setAccessState] = useState<
    "checking" | "authorized" | "denied"
  >("checking");

  const [disputes, setDisputes] = useState<DisputeItem[]>([]);
  const [splits, setSplits] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [message, setMessage] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);

  const fetchDisputes = useCallback(async () => {
    try {
      const data = await api<DisputeItem[]>("/admin/disputes");
      const list = data || [];
      setDisputes(list);

      // Pre-fill each dispute's slider with AI Co-Judge suggested split
      const initialSplits: Record<number, number> = {};
      for (const d of list) {
        initialSplits[d.milestone_id] =
          d.ai_arbitration?.suggested_freelancer_pct ?? 50;
      }
      setSplits(initialSplits);
    } catch (err: unknown) {
      setMessage({
        text: err instanceof Error ? err.message : "Failed to load disputes from SQLite.",
        type: "error",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const user = getUser();
    const token = getToken();
    if (!user || !token) {
      router.replace("/admin/login");
      return;
    }
    if (user.role !== "admin") {
      setAdminUser(user);
      setAccessState("denied");
      setLoading(false);
      return;
    }
    setAdminUser(user);
    setAccessState("authorized");
    fetchDisputes();
  }, [router, fetchDisputes]);

  const handleAdminSignOut = () => {
    clearAuth();
    router.push("/admin/login");
  };

  const setSplitFor = (milestoneId: number, freelancerPct: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(freelancerPct || 0)));
    setSplits((prev) => ({ ...prev, [milestoneId]: clamped }));
  };

  const handleResolveSplit = async (
    dispute: DisputeItem,
    freelancerPct: number
  ) => {
    setActionLoading(dispute.milestone_id);
    setMessage(null);

    try {
      const res = await api<{
        message: string;
        freelancer_payout_inr: number;
        buyer_refund_inr: number;
      }>(`/admin/disputes/${dispute.milestone_id}/resolve`, {
        method: "POST",
        body: { freelancer_pct: freelancerPct },
      });

      setMessage({
        text: res.message,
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

  if (accessState === "checking") {
    return (
      <div className="min-h-screen bg-canvas flex flex-col justify-center items-center text-secondary">
        <Loader2 className="w-8 h-8 animate-spin text-paytm-navy" />
        <span className="mt-3 text-xs font-mono">
          Verifying Arbitrator Session...
        </span>
      </div>
    );
  }

  if (accessState === "denied") {
    return (
      <div className="min-h-screen bg-canvas text-primary flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-rose-200 bg-surface p-8 shadow-sm text-center space-y-5">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-status-disputed flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-status-disputed">
                403 · Access Denied
              </span>
              <h1 className="mt-1 font-display font-bold text-2xl text-primary tracking-display">
                Arbitrator Privileges Required
              </h1>
              <p className="mt-2 text-xs text-secondary leading-relaxed">
                You are currently signed in as{" "}
                <strong className="font-mono text-primary">
                  @{adminUser?.username}
                </strong>{" "}
                (regular user). The Dispute Desk is restricted to authorized{" "}
                <code className="font-mono">role=admin</code> accounts.
              </p>
            </div>
            <div className="flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleAdminSignOut}
                className="w-full py-2.5 px-4 rounded-lg bg-paytm-navy hover:bg-paytm-navy-hover text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Sign Out &amp; Go to Admin Sign-In (/admin/login)
              </button>
              <Link
                href="/dashboard"
                className="w-full py-2.5 px-4 rounded-lg border border-border bg-surface hover:bg-zinc-50 text-xs font-medium text-secondary hover:text-primary transition-colors"
              >
                Return to Escrow Workspace
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas text-primary flex flex-col selection:bg-paytm-cyan selection:text-paytm-navy">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
          <div>
            <div className="flex items-center gap-2 text-xs text-secondary mb-1">
              <Link
                href="/dashboard"
                className="hover:text-paytm-navy transition-colors flex items-center gap-1 font-medium"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return to Workspace</span>
              </Link>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-paytm-navy text-paytm-cyan flex items-center justify-center">
                <Scale className="w-4 h-4" />
              </div>
              <h1 className="font-display font-bold text-2xl sm:text-3xl text-primary tracking-display">
                Dispute Desk · AI Co-Judge &amp; Human Split
              </h1>
            </div>
            <p className="mt-1 text-xs text-secondary">
              100% SQLite-backed live DISPUTED milestones · Signed in as{" "}
              <span className="font-mono font-semibold text-paytm-navy">
                @{adminUser?.username}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setRefreshing(true);
                fetchDisputes();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border bg-surface hover:bg-zinc-50 text-xs font-medium text-secondary hover:text-primary transition-colors shadow-xs cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-paytm-cyan" : ""}`}
              />
              <span>Refresh SQLite Queue</span>
            </button>

            <button
              type="button"
              onClick={handleAdminSignOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-status-disputed transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out Admin</span>
            </button>
          </div>
        </div>

        {message && (
          <div
            className={`p-4 rounded-xl border text-xs flex items-center gap-3 ${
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

        {/* Live SQLite Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-border bg-surface p-5 shadow-xs">
            <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
              Live Disputed Milestones
            </span>
            <div className="mt-2 font-mono font-bold text-3xl text-primary font-tabular">
              {disputes.length}
            </div>
            <span className="text-[11px] text-secondary mt-1 block">
              Queried directly from SQLite (`status=DISPUTED`)
            </span>
          </div>

          <div className="rounded-xl border border-border bg-surface p-5 shadow-xs">
            <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
              Frozen in Paytm Reserve
            </span>
            <div className="mt-2 font-mono font-bold text-3xl text-status-disputed font-tabular">
              ₹
              {disputes
                .reduce((acc, curr) => acc + (curr.amount_inr || 0), 0)
                .toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </div>
            <span className="text-[11px] text-secondary mt-1 block">
              Locked pending human split confirmation
            </span>
          </div>

          <div className="rounded-xl border border-border bg-surface p-5 shadow-xs">
            <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
              Arbitration Engine
            </span>
            <div className="mt-2 font-mono font-bold text-2xl text-paytm-navy">
              Gemini 2.5 Co-Judge
            </div>
            <span className="text-[11px] text-secondary mt-1 block">
              Pre-fills 0–100% split from deliverable evidence
            </span>
          </div>
        </div>

        {/* Live Dispute Queue */}
        <section className="space-y-6">
          {loading ? (
            <div className="rounded-2xl border border-border bg-surface p-12 text-center text-secondary">
              <Loader2 className="w-6 h-6 animate-spin text-paytm-navy mx-auto mb-2" />
              <span className="text-xs font-mono">
                Loading live disputed milestones from SQLite...
              </span>
            </div>
          ) : disputes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-surface p-14 text-center max-w-xl mx-auto space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-status-verified flex items-center justify-center mx-auto">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="font-display font-bold text-lg text-primary tracking-display">
                No Active Milestone Disputes
              </h3>
              <p className="text-xs text-secondary leading-relaxed max-w-md mx-auto">
                All Paytm Reserve Pay milestones are proceeding cleanly. If a buyer raises a dispute from the workspace, it will appear here immediately with an AI Co-Judge recommendation.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {disputes.map((d) => {
                const fPct = splits[d.milestone_id] ?? 50;
                const bPct = 100 - fPct;
                const fInr = Math.round((d.amount_inr * fPct) / 100 * 100) / 100;
                const bInr = Math.round((d.amount_inr - fInr) * 100) / 100;
                const isResolving = actionLoading === d.milestone_id;

                return (
                  <div
                    key={d.milestone_id}
                    className="rounded-2xl border border-border bg-surface shadow-sm overflow-hidden"
                  >
                    {/* Header */}
                    <div className="p-6 border-b border-border flex flex-wrap items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 border border-border">
                            #PRT-{d.contract_id} · M{d.order_index}
                          </span>
                          {d.paytm_ref_id && (
                            <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-[#E0F7FE] text-paytm-navy border border-paytm-cyan/30">
                              {d.paytm_ref_id}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FEE2E2] text-[#DC2626]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]" />
                            DISPUTED
                          </span>
                        </div>
                        <h2 className="font-display font-bold text-xl text-primary tracking-display">
                          {d.contract_title} — {d.milestone_title}
                        </h2>
                        <p className="text-xs text-secondary">{d.scope_summary}</p>
                      </div>

                      <div className="text-right">
                        <span className="text-[11px] text-secondary uppercase font-semibold tracking-wider block">
                          Contested Milestone Escrow
                        </span>
                        <span className="font-mono font-bold text-2xl text-primary font-tabular">
                          ₹{d.amount_inr.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>

                    <div className="p-6 space-y-5">
                      {/* Parties & Evidence Grid */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {/* Left: Agreement Criteria & Submission Summary */}
                        <div className="p-4 rounded-xl bg-zinc-50 border border-border space-y-3 text-xs">
                          <div className="flex justify-between font-mono border-b border-border pb-2">
                            <span>
                              Client: <strong className="text-paytm-navy">@{d.buyer_username}</strong>
                            </span>
                            <span>
                              Freelancer:{" "}
                              <strong className="text-status-verified">
                                @{d.freelancer_username}
                              </strong>
                            </span>
                          </div>

                          <div>
                            <div className="font-semibold uppercase text-[10px] tracking-wider text-secondary mb-1">
                              Acceptance Criteria ({d.deliverable_type})
                            </div>
                            <ul className="list-disc pl-4 space-y-0.5 text-primary">
                              {d.acceptance_criteria.map((c, idx) => (
                                <li key={idx}>{c}</li>
                              ))}
                            </ul>
                          </div>

                          <div className="pt-2 border-t border-border space-y-1">
                            <div className="font-semibold uppercase text-[10px] tracking-wider text-secondary flex items-center gap-1">
                              <FileText className="w-3 h-3 text-paytm-cyan" />
                              Submitted Deliverable &amp; Earlier AI Audit
                            </div>
                            {d.submission_url && (
                              <a
                                href={d.submission_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 font-mono text-[11px] text-paytm-navy underline"
                              >
                                <Link2 className="w-3 h-3" />
                                {d.submission_url}
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                            {d.submission_file_name && (
                              <div className="font-mono text-[11px] text-primary">
                                File: {d.submission_file_name}
                              </div>
                            )}
                            {d.submission_content_preview && (
                              <p className="text-[11px] text-secondary bg-white p-2 rounded border border-border line-clamp-3">
                                {d.submission_content_preview}
                              </p>
                            )}
                            {d.ai_audit_report && (
                              <div className="font-mono text-[11px] font-semibold text-paytm-navy pt-1">
                                Earlier Gemini Audit: {d.ai_audit_report.score}/100 —{" "}
                                {d.ai_audit_report.verdict_summary}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Right: Buyer Complaint, Freelancer Response & AI Co-Judge */}
                        <div className="space-y-3 text-xs">
                          <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200 space-y-1">
                            <div className="font-bold uppercase text-[10px] tracking-wider text-status-disputed">
                              Buyer Complaint (@{d.buyer_username})
                            </div>
                            <p className="text-rose-950 leading-relaxed">
                              {d.buyer_complaint || "No complaint text recorded."}
                            </p>
                          </div>

                          {d.freelancer_response && (
                            <div className="p-3.5 rounded-xl bg-zinc-50 border border-border space-y-1">
                              <div className="font-bold uppercase text-[10px] tracking-wider text-secondary">
                                Freelancer Statement (@{d.freelancer_username})
                              </div>
                              <p className="text-primary leading-relaxed">
                                {d.freelancer_response}
                              </p>
                            </div>
                          )}

                          {/* AI Arbitration Co-Judge Card */}
                          {d.ai_arbitration && (
                            <div className="p-4 rounded-xl bg-[#F4FAFE] border border-paytm-cyan/40 space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold text-paytm-navy flex items-center gap-1.5">
                                  <Sparkles className="w-4 h-4 text-paytm-cyan" />
                                  AI Arbitration Co-Judge Recommendation
                                </span>
                                <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-paytm-navy text-white">
                                  {d.ai_arbitration.suggested_freelancer_pct}% Freelancer /{" "}
                                  {d.ai_arbitration.suggested_buyer_pct}% Buyer
                                </span>
                              </div>
                              <p className="text-primary leading-relaxed">
                                {d.ai_arbitration.reasoning}
                              </p>
                              {d.ai_arbitration.key_facts?.length > 0 && (
                                <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-secondary">
                                  {d.ai_arbitration.key_facts.map((fact, idx) => (
                                    <li key={idx}>{fact}</li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Human Admin 0-100% Split Control */}
                      <div className="p-5 rounded-xl bg-zinc-50 border border-border space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-paytm-navy">
                            Human Admin Final Decision (0–100% Escrow Split)
                          </span>
                          <span className="text-[11px] font-mono text-secondary">
                            Pre-filled with AI Co-Judge suggestion
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                          {/* Freelancer % input */}
                          <div className="md:col-span-3">
                            <label className="block text-[10px] font-semibold uppercase text-secondary mb-1">
                              @{d.freelancer_username} (%)
                            </label>
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={fPct}
                                onChange={(e) =>
                                  setSplitFor(d.milestone_id, Number(e.target.value))
                                }
                                className="w-20 px-2.5 py-1.5 bg-surface border border-border rounded-lg text-sm font-mono font-bold text-status-verified"
                              />
                              <span className="font-mono text-xs text-primary">
                                ₹{fInr.toLocaleString("en-IN")}
                              </span>
                            </div>
                          </div>

                          {/* Range Slider */}
                          <div className="md:col-span-6 space-y-1">
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={fPct}
                              onChange={(e) =>
                                setSplitFor(d.milestone_id, Number(e.target.value))
                              }
                              className="w-full accent-[#002970] cursor-pointer"
                            />
                            <div className="flex justify-between text-[10px] font-mono text-secondary">
                              <span>0% (Full Refund)</span>
                              <span>50/50</span>
                              <span>100% (Full Release)</span>
                            </div>
                          </div>

                          {/* Buyer % input */}
                          <div className="md:col-span-3 md:text-right">
                            <label className="block text-[10px] font-semibold uppercase text-secondary mb-1">
                              Refund @{d.buyer_username} (%)
                            </label>
                            <div className="flex items-center md:justify-end gap-2">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={bPct}
                                onChange={(e) =>
                                  setSplitFor(
                                    d.milestone_id,
                                    100 - Number(e.target.value)
                                  )
                                }
                                className="w-20 px-2.5 py-1.5 bg-surface border border-border rounded-lg text-sm font-mono font-bold text-paytm-navy"
                              />
                              <span className="font-mono text-xs text-primary">
                                ₹{bInr.toLocaleString("en-IN")}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* One-Click & Confirm Split Buttons */}
                        <div className="pt-3 border-t border-border flex flex-wrap items-center justify-end gap-2.5">
                          <button
                            type="button"
                            disabled={isResolving}
                            onClick={() => handleResolveSplit(d, 0)}
                            className="px-3.5 py-2 rounded-lg border border-border bg-surface hover:bg-zinc-100 text-primary text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <X className="w-3.5 h-3.5 text-status-disputed" />
                            <span>100% Refund to Buyer</span>
                          </button>

                          <button
                            type="button"
                            disabled={isResolving}
                            onClick={() => handleResolveSplit(d, 100)}
                            className="px-3.5 py-2 rounded-lg bg-status-verified hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>100% to Freelancer</span>
                          </button>

                          <button
                            type="button"
                            disabled={isResolving}
                            onClick={() => handleResolveSplit(d, fPct)}
                            className="px-4 py-2 rounded-lg bg-paytm-navy hover:bg-paytm-navy-hover text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
                          >
                            {isResolving ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-paytm-cyan" />
                            ) : (
                              <Scale className="w-3.5 h-3.5 text-paytm-cyan" />
                            )}
                            <span>
                              Confirm Custom Split ({fPct}% / {bPct}%)
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
