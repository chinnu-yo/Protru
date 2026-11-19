"use client";

import React, { useState } from "react";
import { Contract } from "@/types";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Clock,
  User,
  ArrowUpRight,
  ShieldCheck,
  Check,
  X,
  Send,
  AlertTriangle,
  Loader2,
} from "lucide-react";

interface ContractCardProps {
  contract: Contract;
  currentUserId: number;
  currentUsername: string;
  onAction: (action: string, contract: Contract) => Promise<void>;
  onOpenDispute: (contract: Contract) => void;
}

export function ContractCard({
  contract,
  currentUserId,
  currentUsername,
  onAction,
  onOpenDispute,
}: ContractCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [loadingAction, setLoadingAction] = useState<string | null>(null);

  const isBuyer =
    contract.buyer_id === currentUserId ||
    contract.buyer_username?.toLowerCase() === currentUsername?.toLowerCase();

  const isFreelancer =
    contract.freelancer_id === currentUserId ||
    contract.freelancer_username?.toLowerCase() === currentUsername?.toLowerCase();

  const counterparty = isBuyer
    ? `@${contract.freelancer_username}`
    : `@${contract.buyer_username}`;

  const counterpartyRole = isBuyer ? "Freelancer" : "Buyer / Client";

  const handleRunAction = async (action: string) => {
    setLoadingAction(action);
    try {
      await onAction(action, contract);
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-surface shadow-sm hover:border-zinc-300 transition-all overflow-hidden">
      {/* Top Card Row */}
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 border border-border">
              #PRT-{contract.id}
            </span>
            <StatusBadge status={contract.status} />
          </div>

          <div className="text-right">
            <span className="text-[11px] text-secondary uppercase font-semibold tracking-wider block">
              Escrow Value
            </span>
            <span className="font-mono font-bold text-xl sm:text-2xl text-primary font-tabular">
              ₹{contract.amount_inr.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Title and Scope */}
        <div className="pt-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-display font-bold text-base sm:text-lg text-primary tracking-display">
                {contract.title}
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-secondary leading-relaxed line-clamp-2">
                {contract.scope_summary}
              </p>
            </div>
          </div>

          {/* Metadata badges */}
          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-secondary">
            <div className="flex items-center gap-1.5 bg-zinc-50 px-2.5 py-1 rounded-md border border-border">
              <User className="w-3.5 h-3.5 text-zinc-400" />
              <span>
                {counterpartyRole}: <strong className="text-primary font-mono">{counterparty}</strong>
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
          </div>
        </div>

        {/* Dispute alert banner if contract is disputed */}
        {contract.status === "DISPUTED" && contract.dispute_reason && (
          <div className="mt-4 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-status-disputed text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">Dispute In Progress:</div>
              <div className="mt-0.5 text-rose-800">{contract.dispute_reason}</div>
              <div className="mt-1 text-[11px] text-rose-600">
                Pending resolution at the Dispute Desk. Both balances remain frozen.
              </div>
            </div>
          </div>
        )}

        {/* Expandable Deliverables checklist */}
        <div className="mt-4 pt-3 border-t border-border">
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="flex items-center justify-between w-full text-xs font-semibold text-secondary hover:text-primary transition-colors py-1"
          >
            <span className="flex items-center gap-1.5 uppercase tracking-wider text-[11px]">
              AI Milestones & Deliverables ({contract.deliverables?.length || 0})
            </span>
            {expanded ? (
              <ChevronUp className="w-4 h-4 text-zinc-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-zinc-400" />
            )}
          </button>

          {expanded && (
            <div className="mt-3 space-y-2 pt-2 border-t border-zinc-100 animate-in fade-in duration-150">
              {contract.deliverables && contract.deliverables.length > 0 ? (
                contract.deliverables.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 text-xs text-primary bg-zinc-50 p-2.5 rounded-lg border border-border"
                  >
                    <CheckCircle2 className="w-4 h-4 text-status-verified shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{item}</span>
                  </div>
                ))
              ) : (
                <div className="text-xs text-secondary italic">
                  Standard delivery as agreed in project scope.
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Action Bar Footer — Context-aware state machine transitions */}
      <div className="px-5 py-3.5 bg-zinc-50 border-t border-border flex flex-wrap items-center justify-between gap-3">
        <div className="text-[11px] text-secondary flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-status-verified" />
          <span>Protocol Verified</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* FREELANCER ACTIONS */}
          {isFreelancer && contract.status === "PENDING_ACCEPTANCE" && (
            <>
              <button
                type="button"
                disabled={!!loadingAction}
                onClick={() => handleRunAction("reject")}
                className="px-3 py-1.5 rounded-lg border border-border bg-surface text-secondary hover:text-status-disputed hover:border-red-200 text-xs font-semibold transition-colors flex items-center gap-1"
              >
                {loadingAction === "reject" ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <X className="w-3 h-3" />
                )}
                <span>Reject & Refund</span>
              </button>

              <button
                type="button"
                disabled={!!loadingAction}
                onClick={() => handleRunAction("accept")}
                className="px-3.5 py-1.5 rounded-lg bg-cobalt hover:bg-cobalt-hover text-white text-xs font-semibold transition-colors shadow-sm flex items-center gap-1.5"
              >
                {loadingAction === "accept" ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Check className="w-3 h-3" />
                )}
                <span>Accept Contract</span>
              </button>
            </>
          )}

          {isFreelancer && contract.status === "IN_PROGRESS" && (
            <button
              type="button"
              disabled={!!loadingAction}
              onClick={() => handleRunAction("request-release")}
              className="px-3.5 py-1.5 rounded-lg bg-cobalt hover:bg-cobalt-hover text-white text-xs font-semibold transition-colors shadow-sm flex items-center gap-1.5"
            >
              {loadingAction === "request-release" ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Send className="w-3 h-3" />
              )}
              <span>Request Fund Release</span>
            </button>
          )}

          {/* BUYER ACTIONS */}
          {isBuyer &&
            (contract.status === "RELEASE_REQUESTED" || contract.status === "IN_PROGRESS") && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenDispute(contract)}
                  className="px-3 py-1.5 rounded-lg border border-border bg-surface text-secondary hover:text-status-disputed hover:border-red-200 text-xs font-semibold transition-colors flex items-center gap-1"
                >
                  <AlertTriangle className="w-3 h-3 text-status-disputed" />
                  <span>Raise Dispute</span>
                </button>

                <button
                  type="button"
                  disabled={!!loadingAction}
                  onClick={() => handleRunAction("approve-release")}
                  className="px-3.5 py-1.5 rounded-lg bg-status-verified hover:bg-emerald-700 text-white text-xs font-semibold transition-colors shadow-sm flex items-center gap-1.5"
                >
                  {loadingAction === "approve-release" ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Check className="w-3 h-3" />
                  )}
                  <span>Approve & Release Funds</span>
                </button>
              </>
            )}

          {/* Informational badges for terminal states */}
          {contract.status === "COMPLETED" && (
            <span className="text-xs font-mono text-status-verified font-medium">
              ✓ Funds Credited to Freelancer
            </span>
          )}

          {contract.status === "REJECTED" && (
            <span className="text-xs font-mono text-secondary">
              Refunded to Buyer
            </span>
          )}

          {contract.status.startsWith("RESOLVED_") && (
            <span className="text-xs font-mono text-zinc-600">
              Resolved by Arbitrator
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
