"use client";

import React, { useState } from "react";
import { api } from "@/lib/api";
import { Contract, GeneratedContract, GeneratedMilestone } from "@/types";
import {
  X,
  Sparkles,
  Lock,
  Plus,
  Trash2,
  Calendar,
  AlertCircle,
  Loader2,
  CheckCircle2,
  ShieldCheck,
  Smartphone,
  Clock,
} from "lucide-react";

interface CreateContractDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newContract: Contract) => void;
  availableBalance: number;
  onOpenAddFunds: () => void;
}

const DELIVERABLE_TYPES = [
  "CSV",
  "JSON",
  "PDF",
  "DOCX",
  "TXT",
  "UI_IMAGE",
  "CODE_ZIP",
  "URL",
  "VIDEO",
  "Copywriting Doc",
  "Branding Deck",
];

export function CreateContractDrawer({
  isOpen,
  onClose,
  onSuccess,
  availableBalance,
  onOpenAddFunds,
}: CreateContractDrawerProps) {
  const [rawPrompt, setRawPrompt] = useState("");
  const [budgetInput, setBudgetInput] = useState<string>("");
  const [freelancerUsername, setFreelancerUsername] = useState("");
  const [usernameStatus, setUsernameStatus] = useState<
    "idle" | "checking" | "valid" | "invalid"
  >("idle");

  const [generating, setGenerating] = useState(false);
  const [showLockModal, setShowLockModal] = useState(false);
  const [locking, setLocking] = useState(false);
  const [lockedContract, setLockedContract] = useState<Contract | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [contractData, setContractData] = useState<GeneratedContract>({
    project_title: "",
    title: "",
    scope_summary: "",
    revision_limit: 2,
    deliverables: [],
    deadline: "7 business days from escrow lock",
    amount_inr: 12000,
    milestones: [
      {
        title: "Milestone 1: Initial Draft & Architecture",
        deliverable_type: "Copywriting Doc",
        deliverable_description: "Submit structured first-pass draft or spec document.",
        acceptance_criteria: [
          "Covers all core requirements stated in the brief",
          "Zero placeholder or Lorem Ipsum text",
          "Ready for client review and feedback",
        ],
        amount_percent: 40,
        amount_inr: 4800,
        review_window_hours: 48,
      },
      {
        title: "Milestone 2: Production Build & Handover",
        deliverable_type: "URL",
        deliverable_description: "Live accessible URL or repository PR meeting all specs.",
        acceptance_criteria: [
          "Publicly accessible URL or repository submitted",
          "All core functionality and responsive UI verified",
          "Zero critical runtime errors or broken links",
        ],
        amount_percent: 60,
        amount_inr: 7200,
        review_window_hours: 48,
      },
    ],
  });

  if (!isOpen) return null;

  const totalPct = contractData.milestones.reduce(
    (acc, m) => acc + Number(m.amount_percent || 0),
    0
  );

  const recalculateMilestoneAmounts = (
    milestones: GeneratedMilestone[],
    totalInr: number
  ): GeneratedMilestone[] => {
    if (milestones.length === 0) return [];
    let running = 0;
    return milestones.map((m, idx) => {
      if (idx === milestones.length - 1) {
        return { ...m, amount_inr: Math.max(0, totalInr - running) };
      }
      const amt = Math.round((totalInr * (m.amount_percent || 0)) / 100);
      running += amt;
      return { ...m, amount_inr: amt };
    });
  };

  const handleValidateUsername = async (handle: string) => {
    const clean = handle.trim().toLowerCase().replace(/^@/, "");
    setFreelancerUsername(clean);

    if (!clean) {
      setUsernameStatus("idle");
      return;
    }

    setUsernameStatus("checking");
    try {
      const res = await api<{ exists: boolean; username?: string }>(
        `/users/search?username=${encodeURIComponent(clean)}`
      );
      setUsernameStatus(res?.exists ? "valid" : "invalid");
    } catch {
      setUsernameStatus("invalid");
    }
  };

  const handleGenerateAI = async () => {
    if (!rawPrompt.trim()) {
      setError("Please describe your project brief (English or Hinglish) first.");
      return;
    }

    setGenerating(true);
    setError(null);

    try {
      const parsedBudget = Number(budgetInput);
      const generated = await api<GeneratedContract>("/ai/generate-contract", {
        method: "POST",
        body: {
          raw_prompt: rawPrompt.trim(),
          ...(parsedBudget >= 100 ? { budget_inr: parsedBudget } : {}),
        },
      });

      const total = Number(generated.amount_inr) || parsedBudget || 10000;
      const normalizedMilestones = recalculateMilestoneAmounts(
        generated.milestones || [],
        total
      );

      setContractData({
        ...generated,
        title: generated.project_title || generated.title,
        amount_inr: total,
        milestones: normalizedMilestones,
      });
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "AI generation failed. Please edit milestones manually."
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleTotalBudgetChange = (newTotal: number) => {
    setContractData((prev) => ({
      ...prev,
      amount_inr: newTotal,
      milestones: recalculateMilestoneAmounts(prev.milestones, newTotal),
    }));
  };

  const handleUpdateMilestone = (
    idx: number,
    patch: Partial<GeneratedMilestone>
  ) => {
    setContractData((prev) => {
      const updated = prev.milestones.map((m, i) =>
        i === idx ? { ...m, ...patch } : m
      );
      return {
        ...prev,
        milestones: recalculateMilestoneAmounts(updated, prev.amount_inr),
      };
    });
  };

  const handleAddMilestone = () => {
    setContractData((prev) => {
      const next = [
        ...prev.milestones,
        {
          title: `Milestone ${prev.milestones.length + 1}: New Deliverable`,
          deliverable_type: "URL",
          deliverable_description: "Describe the expected deliverable.",
          acceptance_criteria: [
            "Meets project scope requirements",
            "Zero placeholder text or broken assets",
            "Ready for client review",
          ],
          amount_percent: 0,
          amount_inr: 0,
          review_window_hours: 48,
        },
      ];
      return { ...prev, milestones: next };
    });
  };

  const handleRemoveMilestone = (idx: number) => {
    if (contractData.milestones.length <= 1) return;
    setContractData((prev) => {
      const next = prev.milestones.filter((_, i) => i !== idx);
      return {
        ...prev,
        milestones: recalculateMilestoneAmounts(next, prev.amount_inr),
      };
    });
  };

  const handleOpenLockConfirmation = () => {
    setError(null);
    if (!freelancerUsername.trim()) {
      setError("Please enter the freelancer's @username (e.g. @alex).");
      return;
    }
    if (!contractData.title.trim()) {
      setError("Project title is required.");
      return;
    }
    if (contractData.amount_inr <= 0) {
      setError("Total budget must be greater than ₹0.");
      return;
    }
    if (Math.round(totalPct) !== 100) {
      setError(
        `Milestone percentages currently sum to ${totalPct}%. They must sum to exactly 100%.`
      );
      return;
    }
    if (contractData.amount_inr > availableBalance) {
      setError(
        `Insufficient Paytm Wallet balance. Need ₹${contractData.amount_inr.toLocaleString(
          "en-IN"
        )}, available ₹${availableBalance.toLocaleString("en-IN")}.`
      );
      return;
    }
    setShowLockModal(true);
  };

  const handleConfirmPaytmLock = async () => {
    setLocking(true);
    setError(null);

    try {
      const created = await api<Contract>("/contracts", {
        method: "POST",
        body: {
          freelancer_username: freelancerUsername.trim().toLowerCase().replace(/^@/, ""),
          title: contractData.title.trim(),
          scope_summary: contractData.scope_summary.trim(),
          revision_limit: contractData.revision_limit || 2,
          deadline: contractData.deadline.trim(),
          amount_inr: contractData.amount_inr,
          milestones: contractData.milestones.map((m) => ({
            title: m.title.trim(),
            deliverable_type: m.deliverable_type,
            deliverable_description: m.deliverable_description.trim(),
            acceptance_criteria: m.acceptance_criteria.filter((c) => c.trim().length > 0),
            amount_percent: m.amount_percent,
            amount_inr: m.amount_inr,
            deadline_days: m.deadline_days || 7,
            review_window_hours: m.review_window_hours || 48,
          })),
        },
      });

      setLockedContract(created);
      onSuccess(created);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to lock funds in Paytm Reserve Pay."
      );
      setShowLockModal(false);
    } finally {
      setLocking(false);
    }
  };

  const handleCloseAll = () => {
    setShowLockModal(false);
    setLockedContract(null);
    setError(null);
    onClose();
  };

  const isBalanceSufficient = availableBalance >= contractData.amount_inr;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-surface h-full shadow-2xl flex flex-col border-l border-border overflow-hidden relative">
        {/* Header */}
        <div className="p-6 border-b border-border flex items-center justify-between shrink-0 bg-surface">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-paytm-navy text-white flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-paytm-cyan" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-primary tracking-display">
                AI Agreement & Milestone Architect
              </h2>
              <span className="text-xs text-secondary">
                Gemini 2.5 Flash · Locks funds via Paytm Wallet / UPI Reserve Pay
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCloseAll}
            className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-zinc-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-status-disputed text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{error}</div>
            </div>
          )}

          {/* Section 1: Rough Natural-Language Brief (English / Hinglish) */}
          <div className="p-4 rounded-xl bg-[#F4FAFE] border border-paytm-cyan/30 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-paytm-navy flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-paytm-cyan" />
                Project Brief (English or Hinglish)
              </span>
              <span className="text-[11px] font-mono text-paytm-navy font-semibold">
                gemini-2.5-flash
              </span>
            </div>

            <textarea
              rows={3}
              value={rawPrompt}
              onChange={(e) => setRawPrompt(e.target.value)}
              placeholder="e.g. Bhai ek D2C coffee brand ke liye Shopify landing page aur Hinglish Meta ad copy chahiye within 7 days, budget 15000 INR"
              className="w-full p-3 bg-surface border border-border rounded-lg text-xs text-primary placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-paytm-cyan/30 focus:border-paytm-navy transition-colors resize-none leading-relaxed"
            />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-secondary">
                  Total Budget (₹):
                </span>
                <input
                  type="number"
                  min="100"
                  step="500"
                  placeholder="Auto or e.g. 15000"
                  value={budgetInput}
                  onChange={(e) => setBudgetInput(e.target.value)}
                  className="w-36 px-2.5 py-1.5 bg-surface border border-border rounded-lg text-xs font-mono font-semibold text-primary focus:outline-none focus:border-paytm-navy"
                />
              </div>

              <button
                type="button"
                onClick={handleGenerateAI}
                disabled={generating || !rawPrompt.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-paytm-navy hover:bg-paytm-navy-hover text-white font-semibold text-xs transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-paytm-cyan" />
                    <span>Structuring Milestones...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-paytm-cyan" />
                    <span>Generate Milestones with AI</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Section 2: Target Freelancer + Agreement Meta */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1.5">
                Target Freelancer Handle
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-400 font-mono text-xs">
                  @
                </div>
                <input
                  type="text"
                  placeholder="alex (or priya_studio)"
                  value={freelancerUsername}
                  onChange={(e) => handleValidateUsername(e.target.value)}
                  className="w-full pl-8 pr-10 py-2 bg-surface border border-border rounded-lg text-xs font-mono text-primary placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-paytm-cyan/30 focus:border-paytm-navy"
                />
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                  {usernameStatus === "checking" && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-zinc-400" />
                  )}
                  {usernameStatus === "valid" && (
                    <CheckCircle2 className="w-4 h-4 text-status-verified" />
                  )}
                  {usernameStatus === "invalid" && (
                    <span className="text-[10px] text-status-disputed font-mono">
                      Not found
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1.5">
                Revision Limit & Budget (₹)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={contractData.revision_limit}
                  onChange={(e) =>
                    setContractData((prev) => ({
                      ...prev,
                      revision_limit: Number(e.target.value) || 2,
                    }))
                  }
                  title="Included revision rounds"
                  className="px-3 py-2 bg-surface border border-border rounded-lg text-xs font-mono text-primary focus:outline-none focus:border-paytm-navy"
                />
                <input
                  type="number"
                  min={100}
                  step={500}
                  value={contractData.amount_inr || ""}
                  onChange={(e) => handleTotalBudgetChange(Number(e.target.value))}
                  className="px-3 py-2 bg-surface border border-border rounded-lg text-xs font-mono font-bold text-primary focus:outline-none focus:border-paytm-navy"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1">
                Project Title
              </label>
              <input
                type="text"
                value={contractData.title}
                onChange={(e) =>
                  setContractData((prev) => ({
                    ...prev,
                    title: e.target.value,
                    project_title: e.target.value,
                  }))
                }
                placeholder="D2C Brand Landing Page & Ad Copy"
                className="w-full px-3 py-2 bg-surface border border-border rounded-lg text-xs font-semibold text-primary focus:outline-none focus:border-paytm-navy"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1">
                Deadline
              </label>
              <div className="relative">
                <Calendar className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={contractData.deadline}
                  onChange={(e) =>
                    setContractData((prev) => ({ ...prev, deadline: e.target.value }))
                  }
                  className="w-full pl-8 pr-3 py-2 bg-surface border border-border rounded-lg text-xs text-primary focus:outline-none focus:border-paytm-navy"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1">
              Scope Summary
            </label>
            <textarea
              rows={2}
              value={contractData.scope_summary}
              onChange={(e) =>
                setContractData((prev) => ({
                  ...prev,
                  scope_summary: e.target.value,
                }))
              }
              className="w-full px-3 py-2 bg-surface border border-border rounded-lg text-xs text-primary focus:outline-none focus:border-paytm-navy resize-none leading-relaxed"
            />
          </div>

          {/* Section 3: AI-Generated Milestones with Binary Criteria */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
                  Escrow Milestones ({contractData.milestones.length})
                </span>
                <span
                  className={`font-mono text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                    Math.round(totalPct) === 100
                      ? "bg-emerald-50 text-status-verified"
                      : "bg-rose-50 text-status-disputed"
                  }`}
                >
                  Total Split: {totalPct}%
                </span>
              </div>

              <button
                type="button"
                onClick={handleAddMilestone}
                className="inline-flex items-center gap-1 text-xs font-semibold text-paytm-navy hover:text-paytm-cyan cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Milestone</span>
              </button>
            </div>

            <div className="space-y-3">
              {contractData.milestones.map((m, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-border bg-zinc-50/70 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-paytm-navy text-white">
                      M{idx + 1}
                    </span>

                    <input
                      type="text"
                      value={m.title}
                      onChange={(e) =>
                        handleUpdateMilestone(idx, { title: e.target.value })
                      }
                      className="flex-1 px-2.5 py-1 bg-surface border border-border rounded-md text-xs font-semibold text-primary focus:outline-none focus:border-paytm-navy"
                    />

                    <select
                      value={m.deliverable_type}
                      onChange={(e) =>
                        handleUpdateMilestone(idx, {
                          deliverable_type: e.target.value,
                        })
                      }
                      className="px-2 py-1 bg-surface border border-border rounded-md text-[11px] font-mono text-paytm-navy focus:outline-none"
                    >
                      {!DELIVERABLE_TYPES.includes(m.deliverable_type) && (
                        <option value={m.deliverable_type}>
                          {m.deliverable_type}
                        </option>
                      )}
                      {DELIVERABLE_TYPES.map((dt) => (
                        <option key={dt} value={dt}>
                          {dt}
                        </option>
                      ))}
                    </select>

                    {contractData.milestones.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveMilestone(idx)}
                        className="p-1 text-zinc-400 hover:text-status-disputed"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <textarea
                    rows={2}
                    value={m.deliverable_description}
                    onChange={(e) =>
                      handleUpdateMilestone(idx, {
                        deliverable_description: e.target.value,
                      })
                    }
                    className="w-full px-2.5 py-1.5 bg-surface border border-border rounded-md text-xs text-primary focus:outline-none focus:border-paytm-navy resize-none"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-secondary">Weight %:</span>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={m.amount_percent}
                        onChange={(e) =>
                          handleUpdateMilestone(idx, {
                            amount_percent: Number(e.target.value),
                          })
                        }
                        className="w-16 px-2 py-1 bg-surface border border-border rounded text-xs font-mono font-bold text-primary"
                      />
                      <span className="font-mono font-bold text-paytm-navy">
                        = ₹{(m.amount_inr || 0).toLocaleString("en-IN")}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-secondary font-mono">
                      <span className="flex items-center gap-1">
                        Days:
                        <input
                          type="number"
                          min={1}
                          max={90}
                          value={m.deadline_days || 7}
                          onChange={(e) =>
                            handleUpdateMilestone(idx, {
                              deadline_days: Number(e.target.value) || 7,
                            })
                          }
                          className="w-12 px-1.5 py-0.5 bg-surface border border-border rounded text-xs font-mono text-primary"
                        />
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-paytm-cyan" />
                        <span>{m.review_window_hours || 48}h window</span>
                      </span>
                    </div>
                  </div>

                  {/* Acceptance Criteria */}
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-secondary block">
                      Objective AI Audit Criteria (Binary Checks)
                    </span>
                    {m.acceptance_criteria.map((crit, cIdx) => (
                      <div key={cIdx} className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-paytm-cyan shrink-0" />
                        <input
                          type="text"
                          value={crit}
                          onChange={(e) => {
                            const nextCrit = [...m.acceptance_criteria];
                            nextCrit[cIdx] = e.target.value;
                            handleUpdateMilestone(idx, {
                              acceptance_criteria: nextCrit,
                            });
                          }}
                          className="flex-1 px-2 py-1 bg-surface border border-border rounded text-[11px] text-primary focus:outline-none focus:border-paytm-navy"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-border shrink-0 bg-surface space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-secondary">Paytm Wallet Available Balance:</span>
            <span className="font-mono font-bold text-primary font-tabular">
              ₹{availableBalance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </span>
          </div>

          {!isBalanceSufficient && (
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-status-escrow text-xs flex items-center justify-between">
              <span>
                Shortfall of ₹
                {(contractData.amount_inr - availableBalance).toLocaleString("en-IN")}
              </span>
              <button
                type="button"
                onClick={onOpenAddFunds}
                className="font-bold underline text-status-escrow hover:text-amber-800 cursor-pointer"
              >
                Load Paytm Wallet
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleOpenLockConfirmation}
            disabled={locking || !isBalanceSufficient}
            className="w-full py-3.5 px-4 rounded-xl bg-paytm-navy hover:bg-paytm-navy-hover text-white font-semibold text-xs sm:text-sm transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <Lock className="w-4 h-4 text-paytm-cyan" />
            <span>
              Lock ₹{contractData.amount_inr.toLocaleString("en-IN")} in Paytm Wallet / UPI Reserve Pay
            </span>
          </button>
        </div>

        {/* Simulated Paytm Wallet / UPI Reserve Pay Lock Confirmation Modal */}
        {(showLockModal || lockedContract) && (
          <div className="absolute inset-0 z-20 bg-black/50 backdrop-blur-sm flex items-center justify-center p-6">
            <div className="bg-surface rounded-2xl border border-border max-w-md w-full p-6 shadow-2xl space-y-5">
              {lockedContract ? (
                <>
                  <div className="flex items-center gap-3 text-status-verified">
                    <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-lg text-primary">
                        Paytm Reserve Lock Confirmed
                      </h3>
                      <span className="text-xs font-mono text-paytm-navy font-semibold">
                        Ref ID: {lockedContract.paytm_ref_id}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-zinc-50 border border-border text-xs space-y-1.5 font-mono">
                    <div>Project: {lockedContract.title}</div>
                    <div>Freelancer: @{lockedContract.freelancer_username}</div>
                    <div>
                      Locked Amount: ₹
                      {lockedContract.amount_inr.toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                      })}
                    </div>
                    <div>
                      Milestones Created: {lockedContract.milestones.length} (All LOCKED)
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCloseAll}
                    className="w-full py-3 rounded-xl bg-paytm-navy hover:bg-paytm-navy-hover text-white font-semibold text-sm cursor-pointer"
                  >
                    View Live Escrow Contract
                  </button>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between border-b border-border pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-paytm-navy text-white flex items-center justify-center">
                        <Smartphone className="w-4 h-4 text-paytm-cyan" />
                      </div>
                      <div>
                        <h3 className="font-display font-bold text-base text-primary">
                          Confirm Paytm Reserve Pay Lock
                        </h3>
                        <span className="text-[11px] text-secondary">
                          Simulated UPI Mandate & PPI Escrow Vault
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowLockModal(false)}
                      className="text-secondary hover:text-primary"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="p-4 rounded-xl bg-[#F4FAFE] border border-paytm-cyan/30 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-secondary">Counterparty</span>
                      <span className="font-mono font-bold text-primary">
                        @{freelancerUsername}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-secondary">Milestones</span>
                      <span className="font-mono font-semibold text-primary">
                        {contractData.milestones.length} Tranches (48h review window)
                      </span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-paytm-cyan/20">
                      <span className="font-semibold text-paytm-navy">
                        Total Reserve Lock
                      </span>
                      <span className="font-mono font-bold text-base text-paytm-navy">
                        ₹{contractData.amount_inr.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-secondary">
                    <ShieldCheck className="w-4 h-4 text-paytm-cyan shrink-0" />
                    <span>
                      Funds stay locked in SQLite until Gemini AI verifies deliverables (score ≥ 80) and buyer approves or 48h window elapses.
                    </span>
                  </div>

                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowLockModal(false)}
                      className="flex-1 py-2.5 rounded-xl border border-border text-xs font-medium text-secondary hover:text-primary"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={locking}
                      onClick={handleConfirmPaytmLock}
                      className="flex-2 py-2.5 px-4 rounded-xl bg-paytm-navy hover:bg-paytm-navy-hover text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {locking ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin text-paytm-cyan" />
                          <span>Locking in Paytm Reserve...</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5 text-paytm-cyan" />
                          <span>
                            Lock ₹{contractData.amount_inr.toLocaleString("en-IN")} Now
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
