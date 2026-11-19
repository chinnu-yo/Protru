import React from "react";
import { ContractStatus } from "@/types";

const statusConfig: Record<
  ContractStatus,
  { label: string; bg: string; text: string; dot: string }
> = {
  PENDING_ACCEPTANCE: {
    label: "Pending Acceptance",
    bg: "bg-[#FEF3C7]",
    text: "text-[#D97706]",
    dot: "bg-[#D97706]",
  },
  IN_PROGRESS: {
    label: "In Progress",
    bg: "bg-blue-50",
    text: "text-[#2563EB]",
    dot: "bg-[#2563EB]",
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
  REJECTED: {
    label: "Rejected & Refunded",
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

export function StatusBadge({ status }: { status: ContractStatus }) {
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
      {config.label}
    </span>
  );
}
