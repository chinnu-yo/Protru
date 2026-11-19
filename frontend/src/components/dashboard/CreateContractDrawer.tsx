"use client";

import React, { useState } from "react";
import { api } from "@/lib/api";
import { GeneratedContract, Contract } from "@/types";
import {
  X,
  Sparkles,
  Lock,
  Plus,
  Trash2,
  Calendar,
  DollarSign,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Search,
  Check,
} from "lucide-react";

interface CreateContractDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newContract: Contract) => void;
  availableBalance: number;
  onOpenAddFunds: () => void;
}

export function CreateContractDrawer({
  isOpen,
  onClose,
  onSuccess,
  availableBalance,
  onOpenAddFunds,
}: CreateContractDrawerProps) {
  // Input Step state
  const [rawPrompt, setRawPrompt] = useState("");
  const [freelancerUsername, setFreelancerUsername] = useState("");
  const [usernameStatus, setUsernameStatus] = useState<"idle" | "checking" | "valid" | "invalid">("idle");

  // AI Generation state
  const [generating, setGenerating] = useState(false);
  const [locking, setLocking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Editable Contract Fields
  const [contractData, setContractData] = useState<GeneratedContract>({
    title: "",
    scope_summary: "",
    deliverables: [""],
    deadline: "",
    amount_inr: 2500,
  });

  if (!isOpen) return null;

  // Step 1: Handle Freelancer Username validation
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
      if (res && res.exists) {
        setUsernameStatus("valid");
      } else {
        setUsernameStatus("invalid");
      }
    } catch {
      // If endpoint returns 404 or fails, treat as invalid or unknown
      setUsernameStatus("invalid");
    }
  };

  // Step 2: Call Gemini AI Generator
  const handleGenerateAI = async () => {
    if (!rawPrompt.trim()) {
      setError("Please describe the project requirements first.");
      return;
    }

    setGenerating(true);
    setError(null);

    try {
      const generated = await api<GeneratedContract>("/ai/generate-contract", {
        method: "POST",
        body: { raw_prompt: rawPrompt },
      });

      setContractData({
        title: generated.title || "Scoped Project Contract",
        scope_summary: generated.scope_summary || "",
        deliverables:
          generated.deliverables && generated.deliverables.length > 0
            ? generated.deliverables
            : ["Standard deliverable export"],
        deadline: generated.deadline || "Within 7 business days",
        amount_inr: Number(generated.amount_inr) || 2500,
      });
    } catch (err: unknown) {
      // Graceful fallback for local development if Gemini key is missing
      setContractData({
        title: "Scoped Freelance Contract",
        scope_summary: rawPrompt,
        deliverables: [
          "Initial design draft / work sample",
          "Final high-res deliverable export",
          "1 revision round included",
        ],
        deadline: "Friday 6:00 PM",
        amount_inr: 2500,
      });
      setError(
        err instanceof Error
          ? `${err.message} (Using local template for demo)`
          : "AI generation failed, fallback loaded."
      );
    } finally {
      setGenerating(false);
    }
  };

  // Step 3: Deliverables list management
  const handleAddDeliverable = () => {
    setContractData((prev) => ({
      ...prev,
      deliverables: [...prev.deliverables, ""],
    }));
  };

  const handleUpdateDeliverable = (index: number, val: string) => {
    setContractData((prev) => {
      const updated = [...prev.deliverables];
      updated[index] = val;
      return { ...prev, deliverables: updated };
    });
  };

  const handleRemoveDeliverable = (index: number) => {
    setContractData((prev) => {
      const updated = prev.deliverables.filter((_, i) => i !== index);
      return {
        ...prev,
        deliverables: updated.length > 0 ? updated : [""],
      };
    });
  };

  // Step 4: Sign & Lock Funds into Escrow
  const handleSignAndLock = async () => {
    if (!freelancerUsername.trim()) {
      setError("Please specify the recipient freelancer's username.");
      return;
    }
    if (!contractData.title.trim()) {
      setError("Contract title is required.");
      return;
    }
    if (contractData.amount_inr <= 0) {
      setError("Escrow amount must be greater than zero.");
      return;
    }
    if (contractData.amount_inr > availableBalance) {
      setError(
        `Insufficient balance. You need ₹${contractData.amount_inr.toLocaleString(
          "en-IN"
        )}, but have only ₹${availableBalance.toLocaleString("en-IN")} available.`
      );
      return;
    }

    setLocking(true);
    setError(null);

    try {
      const createdContract = await api<Contract>("/contracts", {
        method: "POST",
        body: {
          freelancer_username: freelancerUsername.trim().toLowerCase().replace(/^@/, ""),
          title: contractData.title.trim(),
          scope_summary: contractData.scope_summary.trim(),
          deliverables: contractData.deliverables.filter((d) => d.trim().length > 0),
          deadline: contractData.deadline.trim(),
          amount_inr: contractData.amount_inr,
        },
      });

      onSuccess(createdContract);
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to create contract and lock escrow.");
      }
    } finally {
      setLocking(false);
    }
  };

  const isBalanceSufficient = availableBalance >= contractData.amount_inr;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-xl bg-surface h-full shadow-2xl flex flex-col border-l border-border overflow-hidden">
        {/* Drawer Header */}
        <div className="p-6 border-b border-border flex items-center justify-between shrink-0 bg-surface">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cobalt text-white flex items-center justify-center font-bold">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-primary tracking-display">
                Create AI-Scoped Contract
              </h2>
              <span className="text-xs text-secondary">
                Turn plain English into an irrevocable milestone vault
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-zinc-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-status-disputed text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{error}</div>
            </div>
          )}

          {/* Section 1: AI Prompt Input */}
          <div className="p-4 rounded-xl bg-zinc-50 border border-border space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-primary flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-cobalt" />
                Raw Requirements (AI Scoping)
              </span>
              <span className="text-[11px] font-mono text-secondary">
                Powered by Gemini
              </span>
            </div>
            <textarea
              rows={3}
              value={rawPrompt}
              onChange={(e) => setRawPrompt(e.target.value)}
              placeholder="e.g. Need a 60s promo video edited with synced captions and color grading by Friday for 2500 rupees"
              className="w-full p-3 bg-surface border border-border rounded-lg text-xs text-primary placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-cobalt/20 focus:border-cobalt transition-colors resize-none leading-relaxed"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleGenerateAI}
                disabled={generating || !rawPrompt.trim()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary hover:bg-zinc-800 text-white font-medium text-xs transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Analyzing & Scoping...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                    <span>Auto-Generate Contract</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Section 2: Recipient Freelancer */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-secondary">
              Target Freelancer Handle
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-400 font-mono text-xs">
                @
              </div>
              <input
                type="text"
                placeholder="freelancer_username"
                value={freelancerUsername}
                onChange={(e) => handleValidateUsername(e.target.value)}
                className="w-full pl-8 pr-10 py-2.5 bg-surface border border-border rounded-lg text-xs font-mono text-primary placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-cobalt/20 focus:border-cobalt transition-colors"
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
                    User not found
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Section 3: Structured Fields */}
          <div className="space-y-4 pt-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1">
                Contract Title
              </label>
              <input
                type="text"
                value={contractData.title}
                onChange={(e) =>
                  setContractData((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="60-Second Promotional Video Edit"
                className="w-full px-3 py-2 bg-surface border border-border rounded-lg text-xs font-semibold text-primary focus:outline-none focus:ring-2 focus:ring-cobalt/20 focus:border-cobalt transition-colors"
              />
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
                placeholder="Detailed scope summary..."
                className="w-full px-3 py-2 bg-surface border border-border rounded-lg text-xs text-primary focus:outline-none focus:ring-2 focus:ring-cobalt/20 focus:border-cobalt transition-colors resize-none leading-relaxed"
              />
            </div>

            {/* Deliverables Checklist */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-secondary">
                  Deliverables & Milestones
                </label>
                <button
                  type="button"
                  onClick={handleAddDeliverable}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-cobalt hover:text-cobalt-hover"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Item</span>
                </button>
              </div>

              <div className="space-y-2">
                {contractData.deliverables.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="text-zinc-400 font-mono text-xs">{idx + 1}.</span>
                    <input
                      type="text"
                      value={item}
                      onChange={(e) => handleUpdateDeliverable(idx, e.target.value)}
                      placeholder="Specific verifiable deliverable item"
                      className="flex-1 px-3 py-1.5 bg-surface border border-border rounded-lg text-xs text-primary focus:outline-none focus:ring-2 focus:ring-cobalt/20 focus:border-cobalt transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveDeliverable(idx)}
                      className="p-1.5 text-zinc-400 hover:text-status-disputed hover:bg-zinc-100 rounded transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Deadline and Amount in 2 columns */}
            <div className="grid grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1">
                  Target Deadline
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-400">
                    <Calendar className="w-3.5 h-3.5" />
                  </div>
                  <input
                    type="text"
                    value={contractData.deadline}
                    onChange={(e) =>
                      setContractData((prev) => ({
                        ...prev,
                        deadline: e.target.value,
                      }))
                    }
                    placeholder="Friday, 6:00 PM"
                    className="w-full pl-8 pr-3 py-2 bg-surface border border-border rounded-lg text-xs text-primary focus:outline-none focus:ring-2 focus:ring-cobalt/20 focus:border-cobalt transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1">
                  Escrow Amount (INR)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-secondary font-mono font-bold text-xs">
                    ₹
                  </div>
                  <input
                    type="number"
                    min="100"
                    step="100"
                    value={contractData.amount_inr || ""}
                    onChange={(e) =>
                      setContractData((prev) => ({
                        ...prev,
                        amount_inr: Number(e.target.value),
                      }))
                    }
                    placeholder="2500"
                    className="w-full pl-8 pr-3 py-2 bg-surface border border-border rounded-lg text-xs font-mono font-bold text-primary font-tabular focus:outline-none focus:ring-2 focus:ring-cobalt/20 focus:border-cobalt transition-colors"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Drawer Footer Actions */}
        <div className="p-6 border-t border-border shrink-0 bg-surface space-y-3">
          {/* Balance comparison warning */}
          <div className="flex items-center justify-between text-xs">
            <span className="text-secondary">Your Available Balance:</span>
            <span className="font-mono font-bold text-primary font-tabular">
              ₹{availableBalance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </span>
          </div>

          {!isBalanceSufficient && (
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-status-escrow text-xs flex items-center justify-between">
              <span>Shortfall of ₹{(contractData.amount_inr - availableBalance).toLocaleString("en-IN")}</span>
              <button
                type="button"
                onClick={onOpenAddFunds}
                className="font-bold underline text-status-escrow hover:text-amber-800"
              >
                Top Up Now
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleSignAndLock}
            disabled={locking || !isBalanceSufficient}
            className="w-full py-3 px-4 rounded-xl bg-cobalt hover:bg-cobalt-hover text-white font-medium text-xs sm:text-sm transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {locking ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Locking Escrow Vault...</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>
                  Sign & Lock ₹{contractData.amount_inr.toLocaleString("en-IN")} in Escrow
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
