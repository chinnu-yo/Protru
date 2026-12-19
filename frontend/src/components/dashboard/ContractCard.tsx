"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { getToken } from "@/lib/auth";
import { Contract, Milestone } from "@/types";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  EyeOff,
  FastForward,
  FileText,
  Hourglass,
  Link2,
  Loader2,
  Lock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
  User,
  X,
  XCircle,
} from "lucide-react";

const API_HOST = (
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api"
).replace(/\/api\/?$/, "");

interface ContractCardProps {
  contract: Contract;
  currentUserId: number;
  currentUsername: string;
  onRefresh: () => Promise<void>;
  onOpenDispute: (milestone: Milestone, contract: Contract) => void;
}

function CountdownTimer({ targetIso }: { targetIso: string }) {
  const [remainingText, setRemainingText] = useState<string>("");

  useEffect(() => {
    const update = () => {
      const target = new Date(targetIso).getTime();
      const diff = Math.max(0, target - Date.now());
      const hrs = Math.floor(diff / 3_600_000);
      const mins = Math.floor((diff % 3_600_000) / 60_000);
      const secs = Math.floor((diff % 60_000) / 1000);
      setRemainingText(
        `${String(hrs).padStart(2, "0")}h ${String(mins).padStart(2, "0")}m ${String(
          secs
        ).padStart(2, "0")}s`
      );
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [targetIso]);

  return (
    <span className="font-mono font-bold text-status-verified font-tabular">
      {remainingText}
    </span>
  );
}

function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ContractCard({
  contract,
  currentUserId,
  currentUsername,
  onRefresh,
  onOpenDispute,
}: ContractCardProps) {
  const [activeSubmitId, setActiveSubmitId] = useState<number | null>(null);
  const [urlInput, setUrlInput] = useState("");
  const [notesInput, setNotesInput] = useState("");
  const [fileInput, setFileInput] = useState<File | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [busyLabel, setBusyLabel] = useState<string>("");
  const [cardError, setCardError] = useState<string | null>(null);
  const [token, setToken] = useState<string>("");

  useEffect(() => {
    setToken(getToken() || "");
  }, []);

  const isBuyer =
    contract.buyer_id === currentUserId ||
    contract.buyer_username?.toLowerCase() === currentUsername?.toLowerCase();

  const isFreelancer =
    contract.freelancer_id === currentUserId ||
    contract.freelancer_username?.toLowerCase() === currentUsername?.toLowerCase();

  const counterparty = isBuyer
    ? `@${contract.freelancer_username}`
    : `@${contract.buyer_username}`;
  const counterpartyRole = isBuyer ? "Freelancer" : "Client";
  const isPendingAcceptance = contract.status === "PENDING_ACCEPTANCE";
  const isActiveAgreement =
    contract.status === "ACTIVE" || contract.status === "IN_PROGRESS";

  const handleAgreementDecision = async (action: "accept" | "decline") => {
    setCardError(null);
    setBusyKey(`agreement-${action}`);
    setBusyLabel(
      action === "accept" ? "Accepting & Starting Deadlines..." : "Declining & Refunding Client..."
    );

    try {
      await api(`/agreements/${contract.id}/${action}`, { method: "POST" });
      await onRefresh();
    } catch (err: unknown) {
      setCardError(err instanceof Error ? err.message : `Failed to ${action} project.`);
    } finally {
      setBusyKey(null);
      setBusyLabel("");
    }
  };

  const handleSubmitDeliverable = async (
    e: React.FormEvent,
    milestone: Milestone
  ) => {
    e.preventDefault();
    setCardError(null);

    if (!urlInput.trim() && !fileInput && !notesInput.trim()) {
      setCardError(
        "Provide a deliverable URL, upload a file (CSV/JSON/PDF/DOCX/TXT/ZIP/Image), or add notes."
      );
      return;
    }

    setBusyKey(`m-${milestone.id}`);
    setBusyLabel("AI Auditing Deliverable...");

    try {
      const formData = new FormData();
      if (urlInput.trim()) formData.append("submission_url", urlInput.trim());
      if (notesInput.trim()) formData.append("submission_notes", notesInput.trim());
      if (fileInput) formData.append("file", fileInput);

      await api<Milestone>(`/milestones/${milestone.id}/submit`, {
        method: "POST",
        body: formData,
      });

      setActiveSubmitId(null);
      setUrlInput("");
      setNotesInput("");
      setFileInput(null);
      await onRefresh();
    } catch (err: unknown) {
      setCardError(
        err instanceof Error ? err.message : "Deliverable submission failed."
      );
    } finally {
      setBusyKey(null);
      setBusyLabel("");
    }
  };

  const handleMilestoneAction = async (
    milestoneId: number,
    endpoint: string,
    label: string,
    body?: unknown
  ) => {
    setCardError(null);
    setBusyKey(`m-${milestoneId}`);
    setBusyLabel(label);

    try {
      await api(`/milestones/${milestoneId}/${endpoint}`, {
        method: "POST",
        ...(body !== undefined ? { body } : {}),
      });
      await onRefresh();
    } catch (err: unknown) {
      setCardError(err instanceof Error ? err.message : `Action failed.`);
    } finally {
      setBusyKey(null);
      setBusyLabel("");
    }
  };

  return (
    <div className="rounded-xl border border-border bg-surface shadow-sm hover:border-zinc-300 transition-all overflow-hidden">
      {/* Contract Header */}
      <div className="p-5 sm:p-6 border-b border-border">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 border border-border">
              #PRT-{contract.id}
            </span>
            {contract.paytm_ref_id && (
              <span className="font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded bg-[#E0F7FE] text-paytm-navy border border-paytm-cyan/30">
                {contract.paytm_ref_id}
              </span>
            )}
            <StatusBadge
              status={contract.status}
              customLabel={
                isPendingAcceptance && isBuyer
                  ? "Awaiting Freelancer Acceptance (Funds Locked)"
                  : undefined
              }
            />
          </div>

          <div className="text-right">
            <span className="text-[11px] text-secondary uppercase font-semibold tracking-wider block">
              Total Paytm Reserve
            </span>
            <span className="font-mono font-bold text-xl sm:text-2xl text-primary font-tabular">
              ₹{contract.amount_inr.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        <div className="pt-4">
          <h3 className="font-display font-bold text-lg text-primary tracking-display">
            {contract.title}
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-secondary leading-relaxed">
            {contract.scope_summary}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-secondary">
            <div className="flex items-center gap-1.5 bg-zinc-50 px-2.5 py-1 rounded-md border border-border">
              <User className="w-3.5 h-3.5 text-paytm-navy" />
              <span>
                {counterpartyRole}:{" "}
                <strong className="text-primary font-mono">{counterparty}</strong>
              </span>
            </div>

            {contract.deadline && (
              <div className="flex items-center gap-1.5 bg-zinc-50 px-2.5 py-1 rounded-md border border-border">
                <Clock className="w-3.5 h-3.5 text-zinc-400" />
                <span>
                  Deadline: <strong className="text-primary">{contract.deadline}</strong>
                </span>
              </div>
            )}

            <div className="flex items-center gap-1.5 bg-zinc-50 px-2.5 py-1 rounded-md border border-border font-mono">
              <span>Max Revisions: {contract.revision_limit ?? 2}</span>
            </div>
          </div>
        </div>

        {/* FREELANCER ACCEPT / DECLINE BANNER (PENDING_ACCEPTANCE) */}
        {isPendingAcceptance && isFreelancer && (
          <div className="mt-5 p-4 rounded-xl bg-[#F4FAFE] border border-paytm-cyan/40 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-paytm-navy">
                <Hourglass className="w-4 h-4 text-paytm-cyan" />
                <span>New Project Offer — Accept or Decline Before Starting</span>
              </div>
              <span className="font-mono text-[11px] font-semibold text-paytm-navy">
                {contract.milestones.length} Milestone(s) · ₹
                {contract.amount_inr.toLocaleString("en-IN")} Locked
              </span>
            </div>

            <p className="text-xs text-secondary leading-relaxed">
              The client has locked ₹{contract.amount_inr.toLocaleString("en-IN")} in Paytm SafePay Reserve. Review the milestone split and acceptance criteria below, then accept to start the milestone deadlines or decline to refund the client immediately.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={!!busyKey}
                onClick={() => handleAgreementDecision("accept")}
                className="px-4 py-2 rounded-lg bg-paytm-navy hover:bg-paytm-navy-hover text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50"
              >
                {busyKey === "agreement-accept" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-paytm-cyan" />
                ) : (
                  <Check className="w-3.5 h-3.5 text-paytm-cyan" />
                )}
                <span>Accept Project &amp; Start Work</span>
              </button>

              <button
                type="button"
                disabled={!!busyKey}
                onClick={() => handleAgreementDecision("decline")}
                className="px-4 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-status-disputed text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {busyKey === "agreement-decline" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <X className="w-3.5 h-3.5" />
                )}
                <span>Decline &amp; Refund Client</span>
              </button>
            </div>
          </div>
        )}

        {/* BUYER PENDING ACCEPTANCE NOTICE */}
        {isPendingAcceptance && isBuyer && (
          <div className="mt-5 p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-status-escrow flex items-center gap-2.5">
            <Hourglass className="w-4 h-4 shrink-0" />
            <span>
              <strong>Awaiting Freelancer Acceptance (Funds Locked):</strong> @{contract.freelancer_username} must accept this agreement before submitting deliverables or starting milestone deadlines.
            </span>
          </div>
        )}
      </div>

      {/* Milestones List */}
      <div className="p-5 sm:p-6 bg-zinc-50/40 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-paytm-navy flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-paytm-cyan" />
            AI-Verified Escrow Milestones ({contract.milestones?.length || 0})
          </span>
        </div>

        {cardError && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-status-disputed text-xs flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{cardError}</span>
          </div>
        )}

        <div className="space-y-4">
          {(contract.milestones || []).map((m) => {
            const isBusy = busyKey === `m-${m.id}`;
            const isSubmitOpen = activeSubmitId === m.id;
            const preview = m.protected_preview;
            const hasPartialEvidence = Boolean(
              m.submission_url || m.submission_file_name || m.submitted_at
            );

            return (
              <div
                key={m.id}
                className="rounded-xl border border-border bg-surface p-4 sm:p-5 space-y-4 shadow-xs"
              >
                {/* Milestone Header */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-paytm-navy text-white">
                        M{m.order_index}
                      </span>
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-zinc-100 text-secondary border border-border">
                        {m.deliverable_type}
                      </span>
                      <StatusBadge status={m.status} />
                    </div>
                    <h4 className="font-display font-bold text-sm sm:text-base text-primary pt-1">
                      {m.title}
                    </h4>
                    <p className="text-xs text-secondary leading-relaxed">
                      {m.deliverable_description}
                    </p>
                    {m.due_at && (
                      <div className="text-[11px] font-mono text-secondary flex items-center gap-1.5 pt-0.5">
                        <CalendarClock className="w-3.5 h-3.5 text-paytm-cyan" />
                        <span>
                          Due: {new Date(m.due_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} ({m.deadline_days}d window)
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-mono font-bold text-base sm:text-lg text-primary font-tabular">
                      ₹{m.amount_inr.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </div>
                    <div className="text-[11px] font-mono text-secondary">
                      {m.amount_percent}% · {m.review_window_hours}h review
                    </div>
                  </div>
                </div>

                {/* Acceptance Criteria Checkboxes */}
                <div className="p-3 rounded-lg bg-zinc-50 border border-border space-y-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-secondary block">
                    Objective Acceptance Criteria
                  </span>
                  {m.acceptance_criteria.map((crit, idx) => {
                    const checkedItem = m.ai_audit_report?.checked_items?.find(
                      (ci) => ci.criterion === crit
                    );
                    return (
                      <div key={idx} className="flex items-start gap-2 text-xs text-primary">
                        {checkedItem ? (
                          checkedItem.met ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-status-verified shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-status-disputed shrink-0 mt-0.5" />
                          )
                        ) : (
                          <div className="w-3.5 h-3.5 rounded border border-zinc-300 shrink-0 mt-0.5 bg-white" />
                        )}
                        <span>{crit}</span>
                      </div>
                    );
                  })}
                </div>

                {/* OVERDUE BANNER + BUYER CONTROLS */}
                {m.status === "OVERDUE" && (
                  <div className="p-4 rounded-xl bg-rose-50/90 border border-rose-200 text-xs space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-status-disputed flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4" />
                        Deadline Missed — Action Required
                      </span>
                      {m.due_at && (
                        <span className="font-mono text-[11px] text-rose-800">
                          Expired: {new Date(m.due_at).toLocaleDateString("en-IN")}
                        </span>
                      )}
                    </div>
                    <p className="text-rose-950">
                      This milestone passed its {m.deadline_days}-day delivery window without completion.{" "}
                      {isBuyer
                        ? "You can grant extra days or close the milestone and refund locked Paytm Wallet funds."
                        : "Waiting for the client to either extend your deadline or close and refund this milestone."}
                    </p>

                    {isBuyer && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleMilestoneAction(m.id, "extend-deadline", "Extending Deadline (+3 Days)...", {
                              extra_days: 3,
                            })
                          }
                          className="px-3.5 py-1.5 rounded-lg bg-paytm-navy hover:bg-paytm-navy-hover text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-paytm-cyan" />
                          <span>Extend Deadline (+3 Days)</span>
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleMilestoneAction(m.id, "close-overdue", "Refunding to Paytm Wallet...", {
                              action: "refund",
                            })
                          }
                          className="px-3.5 py-1.5 rounded-lg border border-rose-300 bg-white hover:bg-rose-100 text-status-disputed text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Close &amp; Refund to Paytm Wallet</span>
                        </button>

                        {hasPartialEvidence && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleMilestoneAction(m.id, "close-overdue", "Escalating to Dispute Desk...", {
                                action: "dispute",
                              })
                            }
                            className="px-3.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-status-escrow text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>Escalate to Dispute Desk</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* ANTI-THEFT PROTECTED PREVIEW (Buyer View Before RELEASED) */}
                {isBuyer && m.status !== "RELEASED" && preview && (
                  <div className="p-4 rounded-xl bg-[#F4FAFE] border border-paytm-cyan/35 text-xs space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-paytm-navy flex items-center gap-1.5">
                        <EyeOff className="w-4 h-4 text-paytm-cyan" />
                        Protected Escrow Preview (Download Locked Until Release)
                      </span>
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-paytm-navy text-white">
                        ANTI-THEFT MODE
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-secondary">
                      {preview.file_name && (
                        <span>
                          File: <strong className="text-primary">{preview.file_name}</strong>
                        </span>
                      )}
                      {preview.file_size_bytes ? (
                        <span>• {formatBytes(preview.file_size_bytes)}</span>
                      ) : null}
                      {preview.submitted_at && (
                        <span>
                          • Submitted {new Date(preview.submitted_at).toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>

                    {/* Watermarked Low-Res Image Preview */}
                    {preview.kind === "image" && preview.preview_image_url && token && (
                      <div
                        className="relative inline-block rounded-lg overflow-hidden border border-border bg-white p-2 select-none"
                        onContextMenu={(e) => e.preventDefault()}
                      >
                        <img
                          src={`${API_HOST}${preview.preview_image_url}?token=${encodeURIComponent(
                            token
                          )}`}
                          alt="Protected watermarked escrow preview"
                          draggable={false}
                          onContextMenu={(e) => e.preventDefault()}
                          className="max-h-60 w-auto object-contain select-none pointer-events-none rounded"
                        />
                        <div className="mt-1.5 text-[10px] font-mono text-paytm-navy text-center">
                          Watermarked Low-Res Preview · Clean original unlocks after payment release
                        </div>
                      </div>
                    )}

                    {/* Masked Tabular CSV / JSON Preview */}
                    {preview.kind === "tabular" && (
                      <div className="space-y-2">
                        <div className="font-mono text-[11px] text-paytm-navy">
                          Schema: {preview.row_count ?? 0} rows · Columns:{" "}
                          {(preview.columns || []).join(", ") || "Detected"}
                        </div>
                        {preview.masked_rows && preview.masked_rows.length > 0 && (
                          <div className="overflow-x-auto rounded-lg border border-border bg-white">
                            <table className="w-full text-left font-mono text-[11px]">
                              <thead className="bg-zinc-50 border-b border-border text-secondary">
                                <tr>
                                  {(preview.columns || []).map((col, cIdx) => (
                                    <th key={cIdx} className="px-2.5 py-1.5">
                                      {col}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {preview.masked_rows.map((row, rIdx) => (
                                  <tr key={rIdx} className="border-b border-zinc-100 last:border-0">
                                    {row.map((cell, cIdx) => (
                                      <td key={cIdx} className="px-2.5 py-1.5 text-zinc-600">
                                        {cell}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Redacted Document / PDF / Archive / URL Preview */}
                    {(preview.kind === "document" ||
                      preview.kind === "archive" ||
                      preview.kind === "url") && (
                      <div className="p-3 rounded-lg bg-white border border-border space-y-1 text-[11px] text-secondary">
                        {preview.page_count ? (
                          <div className="font-mono text-primary">
                            PDF Pages: {preview.page_count}
                          </div>
                        ) : null}
                        {preview.line_count ? (
                          <div className="font-mono text-primary">
                            Lines: {preview.line_count}
                          </div>
                        ) : null}
                        {preview.file_count ? (
                          <div className="font-mono text-primary">
                            Files inside ZIP: {preview.file_count}
                          </div>
                        ) : null}
                        {preview.masked_domain && (
                          <div className="font-mono text-primary">
                            Verified Host Domain: {preview.masked_domain} (Full URL unlocks upon release)
                          </div>
                        )}
                        {preview.redacted_excerpt && (
                          <div className="font-mono text-zinc-600 pt-1">
                            Redacted Snippet: {preview.redacted_excerpt}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* FREELANCER SUBMISSION SUMMARY OR RELEASED UNLOCKED DOWNLOADS */}
                {(m.status === "RELEASED" || !isBuyer) &&
                  (m.submission_url || m.submission_file_name || m.submission_notes) && (
                    <div className="p-3 rounded-lg bg-[#F4FAFE] border border-paytm-cyan/25 text-xs space-y-2">
                      <div className="font-semibold text-paytm-navy flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-paytm-cyan" />
                        <span>
                          {m.status === "RELEASED"
                            ? "Unlocked Original Deliverable"
                            : "Your Submitted Deliverable Evidence"}
                        </span>
                      </div>
                      {m.submission_url && (
                        <div className="flex items-center gap-1.5 font-mono text-[11px] text-paytm-navy">
                          <Link2 className="w-3 h-3 shrink-0" />
                          <a
                            href={m.submission_url}
                            target="_blank"
                            rel="noreferrer"
                            className="underline hover:text-paytm-cyan inline-flex items-center gap-1 truncate"
                          >
                            {m.submission_url}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      )}
                      {m.submission_file_name && (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-primary">
                            File: {m.submission_file_name}{" "}
                            {m.submission_file_size
                              ? `(${formatBytes(m.submission_file_size)})`
                              : ""}
                          </span>
                          {m.can_download && m.download_url && token && (
                            <a
                              href={`${API_HOST}${m.download_url}?token=${encodeURIComponent(
                                token
                              )}`}
                              download={m.submission_file_name}
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-status-verified hover:bg-emerald-700 text-white text-[11px] font-semibold shadow-xs"
                            >
                              <Download className="w-3 h-3" />
                              <span>Download Original Deliverable</span>
                            </a>
                          )}
                        </div>
                      )}
                      {m.submission_notes && (
                        <div className="text-secondary">Notes: {m.submission_notes}</div>
                      )}
                    </div>
                  )}

                {/* AI Audit Report Card */}
                {m.ai_audit_report && (
                  <div
                    className={`p-4 rounded-xl border text-xs space-y-2.5 ${
                      m.ai_audit_report.passed
                        ? "bg-emerald-50/70 border-emerald-200"
                        : "bg-amber-50/80 border-amber-200"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-bold">
                        <Sparkles
                          className={`w-4 h-4 ${
                            m.ai_audit_report.passed
                              ? "text-status-verified"
                              : "text-status-escrow"
                          }`}
                        />
                        <span
                          className={
                            m.ai_audit_report.passed
                              ? "text-status-verified"
                              : "text-status-escrow"
                          }
                        >
                          {m.ai_audit_report.passed
                            ? "Gemini AI Audit Passed (Score ≥ 80)"
                            : "AI Audit Flagged (Score < 80 — Funds Stay Locked)"}
                        </span>
                      </div>
                      <span
                        className={`font-mono font-bold px-2 py-0.5 rounded-full border ${
                          m.ai_audit_report.passed
                            ? "bg-white text-status-verified border-emerald-200"
                            : "bg-white text-status-disputed border-rose-200"
                        }`}
                      >
                        {m.ai_audit_report.score}/100
                      </span>
                    </div>

                    <p className="text-primary leading-relaxed">
                      {m.ai_audit_report.verdict_summary}
                    </p>

                    {m.ai_audit_report.checked_items?.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        {m.ai_audit_report.checked_items.map((ci, cIdx) => (
                          <div
                            key={cIdx}
                            className="p-2 rounded bg-white/80 border border-black/5 flex items-start gap-2"
                          >
                            {ci.met ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-status-verified shrink-0 mt-0.5" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5 text-status-disputed shrink-0 mt-0.5" />
                            )}
                            <div>
                              <div className="font-medium text-primary">{ci.criterion}</div>
                              <div className="text-[11px] text-secondary mt-0.5">
                                {ci.evidence}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {!m.ai_audit_report.passed &&
                      m.ai_audit_report.missing_items?.length > 0 && (
                        <div className="p-2.5 rounded bg-rose-50 border border-rose-200 text-status-disputed space-y-1">
                          <div className="font-bold uppercase text-[10px] tracking-wider">
                            Missing / Failing Requirements
                          </div>
                          <ul className="list-disc pl-4 space-y-0.5">
                            {m.ai_audit_report.missing_items.map((mi, mIdx) => (
                              <li key={mIdx}>{mi}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                  </div>
                )}

                {/* AWAITING_BUYER 48h Countdown Banner */}
                {m.status === "AWAITING_BUYER" && m.auto_release_at && (
                  <div className="p-3 rounded-lg bg-[#E0F7FE]/60 border border-paytm-cyan/40 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-paytm-navy">
                      <Clock className="w-4 h-4 text-paytm-cyan" />
                      <span>
                        48h Buyer Review Window — Auto-releases in{" "}
                        <CountdownTimer targetIso={m.auto_release_at} />
                      </span>
                    </div>
                  </div>
                )}

                {/* DISPUTED Banner */}
                {m.status === "DISPUTED" && (
                  <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-status-disputed flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4" />
                        Dispute Active — Escalated to SafePay Arbitrator
                      </span>
                      <span className="font-mono text-[11px] text-rose-700">
                        Funds Frozen
                      </span>
                    </div>
                    {m.buyer_complaint && (
                      <div className="text-rose-950">
                        <strong>Buyer Complaint:</strong> {m.buyer_complaint}
                      </div>
                    )}
                    {m.ai_arbitration && (
                      <div className="p-2 rounded bg-white border border-rose-200 font-mono text-[11px] text-paytm-navy">
                        AI Co-Judge Suggestion: {m.ai_arbitration.suggested_freelancer_pct}%
                        Freelancer / {m.ai_arbitration.suggested_buyer_pct}% Buyer Refund
                      </div>
                    )}
                  </div>
                )}

                {/* RESOLVED Banner */}
                {m.status === "RESOLVED" && (
                  <div className="p-3 rounded-lg bg-zinc-100 border border-border text-xs font-mono text-paytm-navy">
                    ✓ Arbitrated Split: {m.final_freelancer_pct}% released to @
                    {contract.freelancer_username} · {m.final_buyer_pct}% refunded to @
                    {contract.buyer_username}
                  </div>
                )}

                {/* Freelancer Submission Form (ONLY when accepted / active & LOCKED or AI_FLAGGED) */}
                {isFreelancer &&
                  isActiveAgreement &&
                  (m.status === "LOCKED" || m.status === "AI_FLAGGED") &&
                  isSubmitOpen && (
                    <form
                      onSubmit={(e) => handleSubmitDeliverable(e, m)}
                      className="p-4 rounded-xl bg-zinc-50 border border-paytm-navy/20 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-paytm-navy">
                          Submit {m.deliverable_type} Deliverable for Strict Gemini AI Audit
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveSubmitId(null)}
                          className="text-xs text-secondary hover:text-primary"
                        >
                          Cancel
                        </button>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-secondary mb-1">
                          Live URL / GitHub PR (optional if uploading a file)
                        </label>
                        <input
                          type="url"
                          value={urlInput}
                          onChange={(e) => setUrlInput(e.target.value)}
                          placeholder="https://example.com or https://github.com/..."
                          className="w-full px-3 py-2 bg-surface border border-border rounded-lg text-xs font-mono text-primary focus:outline-none focus:border-paytm-navy"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-secondary mb-1">
                          Upload File (CSV, JSON, PDF, DOCX, TXT, MD, ZIP, PNG, JPG, WEBP)
                        </label>
                        <label className="flex items-center gap-2 px-3 py-2 bg-surface border border-dashed border-zinc-300 rounded-lg text-xs text-secondary hover:border-paytm-navy cursor-pointer">
                          <Upload className="w-3.5 h-3.5 text-paytm-cyan" />
                          <span>
                            {fileInput ? fileInput.name : "Choose deliverable file..."}
                          </span>
                          <input
                            type="file"
                            accept=".csv,.json,.pdf,.docx,.doc,.txt,.md,.zip,.html,.htm,.png,.jpg,.jpeg,.webp"
                            onChange={(e) =>
                              setFileInput(e.target.files?.[0] || null)
                            }
                            className="hidden"
                          />
                        </label>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-secondary mb-1">
                          Submission Notes
                        </label>
                        <textarea
                          rows={2}
                          value={notesInput}
                          onChange={(e) => setNotesInput(e.target.value)}
                          placeholder="Explain how your submission satisfies the acceptance criteria..."
                          className="w-full px-3 py-2 bg-surface border border-border rounded-lg text-xs text-primary focus:outline-none focus:border-paytm-navy resize-none"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={isBusy}
                        className="w-full py-2.5 rounded-lg bg-paytm-navy hover:bg-paytm-navy-hover text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        {isBusy ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-paytm-cyan" />
                            <span>{busyLabel}</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5 text-paytm-cyan" />
                            <span>Submit &amp; Run AI Audit</span>
                          </>
                        )}
                      </button>
                    </form>
                  )}

                {/* Milestone Action Footer */}
                <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] text-secondary flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-paytm-cyan" />
                    <span>Paytm SafePay Ledger</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Freelancer Submit / Resubmit trigger (HIDDEN if PENDING_ACCEPTANCE) */}
                    {isFreelancer &&
                      isActiveAgreement &&
                      (m.status === "LOCKED" || m.status === "AI_FLAGGED") &&
                      !isSubmitOpen && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveSubmitId(m.id);
                            setCardError(null);
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-paytm-navy hover:bg-paytm-navy-hover text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
                        >
                          <Upload className="w-3.5 h-3.5 text-paytm-cyan" />
                          <span>
                            {m.status === "AI_FLAGGED"
                              ? "Fix & Resubmit Deliverable"
                              : "Submit Deliverable for AI Audit"}
                          </span>
                        </button>
                      )}

                    {/* Demo Helper: Simulate Missed Deadline on LOCKED / AI_FLAGGED */}
                    {isActiveAgreement &&
                      (m.status === "LOCKED" || m.status === "AI_FLAGGED") && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleMilestoneAction(
                              m.id,
                              "simulate-missed-deadline",
                              "Simulating Missed Deadline..."
                            )
                          }
                          title="Demo Control: shifts due_at into the past and sets status=OVERDUE"
                          className="px-3 py-1.5 rounded-lg border border-dashed border-amber-300 bg-amber-50/70 hover:bg-amber-100 text-status-escrow text-xs font-mono font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <CalendarClock className="w-3.5 h-3.5" />
                          <span>Simulate Missed Deadline (+{m.deadline_days || 7}d)</span>
                        </button>
                      )}

                    {/* Buyer Actions on AWAITING_BUYER */}
                    {isBuyer && m.status === "AWAITING_BUYER" && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onOpenDispute(m, contract)}
                          className="px-3 py-1.5 rounded-lg border border-border bg-surface text-secondary hover:text-status-disputed hover:border-red-200 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <AlertTriangle className="w-3.5 h-3.5 text-status-disputed" />
                          <span>Raise Dispute</span>
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleMilestoneAction(
                              m.id,
                              "approve",
                              "Releasing to Paytm Wallet..."
                            )
                          }
                          className="px-3.5 py-1.5 rounded-lg bg-status-verified hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
                        >
                          {isBusy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Check className="w-3.5 h-3.5" />
                          )}
                          <span>Approve &amp; Release</span>
                        </button>
                      </>
                    )}

                    {/* Buyer can also raise dispute on AI_FLAGGED */}
                    {isBuyer && m.status === "AI_FLAGGED" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onOpenDispute(m, contract)}
                        className="px-3 py-1.5 rounded-lg border border-border bg-surface text-secondary hover:text-status-disputed hover:border-red-200 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <AlertTriangle className="w-3.5 h-3.5 text-status-disputed" />
                        <span>Raise Dispute</span>
                      </button>
                    )}

                    {/* Demo Helper: Simulate 48h Expiry on AWAITING_BUYER */}
                    {m.status === "AWAITING_BUYER" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleMilestoneAction(
                            m.id,
                            "simulate-expiry",
                            "Simulating 48h Auto-Release..."
                          )
                        }
                        title="Demo Control: immediately simulates 48h timer expiry and releases funds"
                        className="px-3 py-1.5 rounded-lg border border-dashed border-paytm-cyan bg-[#E0F7FE]/60 hover:bg-[#E0F7FE] text-paytm-navy text-xs font-mono font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <FastForward className="w-3.5 h-3.5 text-paytm-cyan" />
                        )}
                        <span>Simulate 48h Expiry (Demo)</span>
                      </button>
                    )}

                    {m.status === "RELEASED" && (
                      <span className="text-xs font-mono text-status-verified font-semibold">
                        ✓ Credited to @{contract.freelancer_username} Paytm Wallet
                      </span>
                    )}

                    {m.status === "REFUNDED" && (
                      <span className="text-xs font-mono text-secondary">
                        ↺ Refunded to @{contract.buyer_username} Paytm Wallet
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
