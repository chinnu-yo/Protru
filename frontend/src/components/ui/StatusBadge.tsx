import React from "react";
import { ContractStatus, MilestoneStatus } from "@/types";

const statusConfig: Record<
  string,
  { label: string; bg: string; text: string; dot: string }
> = {
  LOCKED: {
    label: "Locked in Paytm Reserve",
    bg: "bg-[#E0F7FE]",
    text: "text-[#002970]",
    dot: "bg-[#00BAF2]",
  },
  AI_AUDITING: {
    label: "AI Auditing",
    bg: "bg-blue-50",
    text: "text-[#002970]",
    dot: "bg-[#00BAF2]",
  },
  AI_FLAGGED: {
    label: "AI Flagged (<80)",
    bg: "bg-[#FEF3C7]",
    text: "text-[#D97706]",
    dot: "bg-[#D97706]",
  },
  AWAITING_BUYER: {
    label: "AI Passed · Awaiting Buyer",
    bg: "bg-[#D1FAE5]",
    text: "text-[#059669]",
    dot: "bg-[#059669]",
  },
  OVERDUE: {
    label: "Overdue · Deadline Missed",
    bg: "bg-[#FEE2E2]",
    text: "text-[#DC2626]",
    dot: "bg-[#DC2626]",
  },
  RELEASED: {
    label: "Released to Paytm Wallet",
    bg: "bg-[#D1FAE5]",
    text: "text-[#059669]",
    dot: "bg-[#059669]",
  },
  RESOLVED: {
    label: "Resolved via Arbitration",
    bg: "bg-zinc-100",
    text: "text-[#002970]",
    dot: "bg-[#002970]",
  },
  REFUNDED: {
    label: "Refunded to Client",
    bg: "bg-zinc-100",
    text: "text-zinc-600",
    dot: "bg-zinc-400",
  },
  PENDING_ACCEPTANCE: {
    label: "Awaiting Freelancer Acceptance",
    bg: "bg-[#FEF3C7]",
    text: "text-[#D97706]",
    dot: "bg-[#D97706]",
  },
  ACTIVE: {
    label: "Active Escrow",
    bg: "bg-[#E0F7FE]",
    text: "text-[#002970]",
    dot: "bg-[#00BAF2]",
  },
  IN_PROGRESS: {
    label: "Active Escrow",
    bg: "bg-[#E0F7FE]",
    text: "text-[#002970]",
    dot: "bg-[#00BAF2]",
  },
  RELEASE_REQUESTED: {
    label: "Release Requested",
    bg: "bg-[#FEF3C7]",
    text: "text-[#D97706]",
    dot: "bg-[#D97706]",
  },
  COMPLETED: {
    label: "Completed & Released",
    bg: "bg-[#D1FAE5]",
    text: "text-[#059669]",
    dot: "bg-[#059669]",
  },
  DECLINED: {
    label: "Declined & Refunded",
    bg: "bg-zinc-100",
    text: "text-zinc-600",
    dot: "bg-zinc-400",
  },
  REJECTED: {
    label: "Declined & Refunded",
    bg: "bg-zinc-100",
    text: "text-zinc-600",
    dot: "bg-zinc-400",
  },
  DISPUTED: {
    label: "Disputed in Escrow",
    bg: "bg-[#FEE2E2]",
    text: "text-[#DC2626]",
    dot: "bg-[#DC2626]",
  },
  RESOLVED_FREELANCER: {
    label: "Resolved → Freelancer",
    bg: "bg-[#D1FAE5]",
    text: "text-[#059669]",
    dot: "bg-[#059669]",
  },
  RESOLVED_BUYER: {
    label: "Resolved → Buyer Refunded",
    bg: "bg-zinc-100",
    text: "text-zinc-700",
    dot: "bg-zinc-500",
  },
};

export function StatusBadge({
  status,
  customLabel,
}: {
  status: ContractStatus | MilestoneStatus | string;
  customLabel?: string;
}) {
  const config = statusConfig[status] || {
    label: status,
    bg: "bg-zinc-100",
    text: "text-zinc-600",
    dot: "bg-zinc-400",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border border-black/5 ${config.bg} ${config.text}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {customLabel || config.label}
    </span>
  );
}
