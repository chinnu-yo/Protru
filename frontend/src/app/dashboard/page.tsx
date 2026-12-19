"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { getUser, setAuth } from "@/lib/auth";
import { Contract, Milestone, User } from "@/types";
import { Navbar } from "@/components/ui/Navbar";
import { WalletStrip } from "@/components/dashboard/WalletStrip";
import { AddFundsModal } from "@/components/dashboard/AddFundsModal";
import { CreateContractDrawer } from "@/components/dashboard/CreateContractDrawer";
import { ContractCard } from "@/components/dashboard/ContractCard";
import { DisputeModal } from "@/components/dashboard/DisputeModal";
import {
  Plus,
  Wallet,
  ShieldAlert,
  Inbox,
  Send,
  CheckCircle2,
  RefreshCw,
  Loader2,
  FileText,
} from "lucide-react";

export default function DashboardPage() {
  const router = useRouter();

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [asBuyer, setAsBuyer] = useState<Contract[]>([]);
  const [asFreelancer, setAsFreelancer] = useState<Contract[]>([]);
  const [activeTab, setActiveTab] = useState<"buyer" | "freelancer" | "completed">(
    "buyer"
  );

  const [isAddFundsOpen, setIsAddFundsOpen] = useState(false);
  const [isCreateDrawerOpen, setIsCreateDrawerOpen] = useState(false);
  const [disputeTarget, setDisputeTarget] = useState<{
    milestone: Milestone;
    contract: Contract;
  } | null>(null);

  const fetchDashboardData = useCallback(async () => {
    try {
      const userRes = await api<User>("/users/me").catch(() => null);
      if (userRes) {
        setCurrentUser(userRes);
        const token = localStorage.getItem("protru_token") || "";
        setAuth(token, userRes);
      }

      const contractsRes = await api<{
        as_buyer: Contract[];
        as_freelancer: Contract[];
      }>("/contracts").catch(() => ({ as_buyer: [], as_freelancer: [] }));

      const buyerList = contractsRes.as_buyer || [];
      const freelancerList = contractsRes.as_freelancer || [];

      setAsBuyer(buyerList);
      setAsFreelancer(freelancerList);

      if (buyerList.length === 0 && freelancerList.length > 0) {
        setActiveTab("freelancer");
      }
    } catch (err) {
      console.error("Dashboard sync error:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const user = getUser();
    if (!user) {
      router.push("/auth");
      return;
    }
    setCurrentUser(user);
    fetchDashboardData();
  }, [router, fetchDashboardData]);

  // Lightweight polling (every 8s) so freelancer uploads & AI audits appear on buyer dashboard automatically
  useEffect(() => {
    if (isAddFundsOpen || isCreateDrawerOpen || !!disputeTarget) return;
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        fetchDashboardData();
      }
    }, 8000);
    return () => clearInterval(interval);
  }, [fetchDashboardData, isAddFundsOpen, isCreateDrawerOpen, disputeTarget]);

  const isTerminalContract = (c: Contract) =>
    c.status === "COMPLETED" ||
    c.status === "DECLINED" ||
    c.status === "REJECTED" ||
    c.status === "RESOLVED" ||
    c.status.startsWith("RESOLVED_");

  const buyerActiveContracts = asBuyer.filter((c) => !isTerminalContract(c));
  const freelancerActiveContracts = asFreelancer.filter((c) => !isTerminalContract(c));

  const pendingAcceptanceCount = asFreelancer.filter(
    (c) => c.status === "PENDING_ACCEPTANCE"
  ).length;

  const actionableFreelancerMilestones = asFreelancer
    .filter((c) => c.status !== "PENDING_ACCEPTANCE")
    .reduce((acc, c) => {
      const count = (c.milestones || []).filter(
        (m) => m.status === "LOCKED" || m.status === "AI_FLAGGED"
      ).length;
      return acc + count;
    }, 0);

  const completedOrResolvedContracts = [...asBuyer, ...asFreelancer]
    .filter((c) => isTerminalContract(c) || c.status === "DISPUTED")
    .filter((c, idx, self) => self.findIndex((item) => item.id === c.id) === idx);

  const currentTabList =
    activeTab === "buyer"
      ? buyerActiveContracts
      : activeTab === "freelancer"
      ? freelancerActiveContracts
      : completedOrResolvedContracts;

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex flex-col justify-center items-center text-secondary">
        <Loader2 className="w-8 h-8 animate-spin text-paytm-navy" />
        <span className="mt-3 text-xs font-mono">
          Synchronizing Paytm SafePay SQLite Ledger...
        </span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas text-primary flex flex-col selection:bg-paytm-cyan selection:text-paytm-navy">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-8">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display font-bold text-2xl sm:text-3xl text-primary tracking-display">
                Paytm SafePay Workspace
              </h1>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E0F7FE] border border-paytm-cyan/30 text-xs font-mono font-semibold text-paytm-navy">
                <span className="w-2 h-2 rounded-full bg-paytm-cyan" />
                <span>@{currentUser?.username}</span>
              </div>
            </div>
            <p className="mt-1 text-xs text-secondary">
              Simulated Paytm Wallet (PPI) &amp; UPI Reserve Pay ledger · Auto-syncs every 8s with SQLite.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setRefreshing(true);
                fetchDashboardData();
              }}
              title="Refresh ledger state"
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg border border-border bg-surface hover:bg-zinc-50 text-xs font-medium text-secondary hover:text-primary transition-colors shadow-xs cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-paytm-cyan" : ""}`}
              />
              <span>Refresh</span>
            </button>

            {currentUser?.role === "admin" && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-border bg-surface hover:bg-zinc-50 text-xs font-medium text-secondary hover:text-primary transition-colors shadow-xs"
              >
                <ShieldAlert className="w-4 h-4 text-status-disputed" />
                <span>Dispute Desk</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setIsAddFundsOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-surface border border-paytm-navy/25 hover:border-paytm-navy text-xs font-semibold text-paytm-navy transition-colors shadow-xs cursor-pointer"
            >
              <Wallet className="w-4 h-4 text-paytm-cyan" />
              <span>Load Paytm Wallet</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCreateDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-paytm-navy hover:bg-paytm-navy-hover text-white text-xs font-semibold transition-colors shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4 text-paytm-cyan" />
              <span>Create AI Milestone Contract</span>
            </button>
          </div>
        </div>

        {/* Live Paytm Wallet Strip */}
        <section>
          <WalletStrip
            availableBalance={currentUser?.available_balance || 0}
            escrowLocked={currentUser?.escrow_locked || 0}
            totalEarned={currentUser?.total_earned || 0}
            onOpenAddFunds={() => setIsAddFundsOpen(true)}
          />
        </section>

        {/* Actionable Freelancer Incoming Request / Milestone Banner */}
        {(pendingAcceptanceCount > 0 || actionableFreelancerMilestones > 0) && (
          <div className="p-4 rounded-xl border border-paytm-cyan/40 bg-[#E0F7FE]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-paytm-navy text-paytm-cyan flex items-center justify-center shrink-0">
                <Inbox className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-paytm-navy flex items-center gap-2">
                  <span>
                    {pendingAcceptanceCount > 0
                      ? `${pendingAcceptanceCount} New Escrow Request${pendingAcceptanceCount > 1 ? "s" : ""} Awaiting Your Acceptance`
                      : `${actionableFreelancerMilestones} Funded Milestone${actionableFreelancerMilestones > 1 ? "s" : ""} Ready for Submission`}
                  </span>
                </div>
                <p className="text-[11px] text-secondary mt-0.5">
                  {pendingAcceptanceCount > 0
                    ? "Review the AI-scoped deliverables and accept to start the deadline clock, or decline to refund the client."
                    : "Funds are pre-locked in Paytm Reserve Pay. Submit a deliverable for instant Gemini AI verification."}
                </p>
              </div>
            </div>
            {activeTab !== "freelancer" && (
              <button
                type="button"
                onClick={() => setActiveTab("freelancer")}
                className="px-3.5 py-2 rounded-lg bg-paytm-navy hover:bg-paytm-navy-hover text-white text-xs font-semibold transition-colors shrink-0 cursor-pointer"
              >
                Open Incoming Tab
              </button>
            )}
          </div>
        )}

        {/* Tabbed Contract & Milestone Ledger */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center p-1 rounded-xl bg-zinc-100 border border-border text-xs font-medium w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setActiveTab("buyer")}
                className={`flex-1 sm:flex-none px-4 py-2 rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  activeTab === "buyer"
                    ? "bg-surface text-paytm-navy font-semibold shadow-xs"
                    : "text-secondary hover:text-primary"
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>As Client (Outgoing)</span>
                <span className="font-mono text-[10px] px-1.5 rounded-full bg-zinc-200/70 text-secondary">
                  {buyerActiveContracts.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("freelancer")}
                className={`flex-1 sm:flex-none px-4 py-2 rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  activeTab === "freelancer"
                    ? "bg-surface text-paytm-navy font-semibold shadow-xs"
                    : "text-secondary hover:text-primary"
                }`}
              >
                <Inbox className="w-3.5 h-3.5" />
                <span>As Freelancer (Incoming)</span>
                <span className="font-mono text-[10px] px-1.5 rounded-full bg-zinc-200/70 text-secondary">
                  {freelancerActiveContracts.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("completed")}
                className={`flex-1 sm:flex-none px-4 py-2 rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  activeTab === "completed"
                    ? "bg-surface text-paytm-navy font-semibold shadow-xs"
                    : "text-secondary hover:text-primary"
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Disputed &amp; History</span>
                <span className="font-mono text-[10px] px-1.5 rounded-full bg-zinc-200/70 text-secondary">
                  {completedOrResolvedContracts.length}
                </span>
              </button>
            </div>

            <div className="text-xs text-secondary font-mono">
              {currentTabList.length} live SQLite agreement
              {currentTabList.length === 1 ? "" : "s"}
            </div>
          </div>

          {currentTabList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center max-w-xl mx-auto space-y-4">
              <div className="w-12 h-12 rounded-full bg-zinc-100 text-zinc-400 flex items-center justify-center mx-auto">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="font-display font-bold text-lg text-primary tracking-display">
                No agreements in this view
              </h3>
              <p className="text-xs text-secondary leading-relaxed max-w-md mx-auto">
                {activeTab === "buyer"
                  ? "Create an AI-scoped milestone agreement and lock funds via Paytm Wallet / UPI Reserve Pay."
                  : activeTab === "freelancer"
                  ? "No incoming milestone contracts assigned to your handle yet."
                  : "No completed, declined, or disputed agreements in your history."}
              </p>
              {activeTab === "buyer" && (
                <button
                  type="button"
                  onClick={() => setIsCreateDrawerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-paytm-navy text-white text-xs font-semibold hover:bg-paytm-navy-hover transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-paytm-cyan" />
                  <span>Create AI Milestone Contract</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              {currentTabList.map((contract) => (
                <ContractCard
                  key={contract.id}
                  contract={contract}
                  currentUserId={currentUser?.id || 0}
                  currentUsername={currentUser?.username || ""}
                  onRefresh={fetchDashboardData}
                  onOpenDispute={(milestone, parentContract) =>
                    setDisputeTarget({ milestone, contract: parentContract })
                  }
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <AddFundsModal
        isOpen={isAddFundsOpen}
        onClose={() => setIsAddFundsOpen(false)}
        userEmail={currentUser?.email}
        userName={currentUser?.username}
        onSuccess={(newBal) => {
          if (currentUser) {
            setCurrentUser({ ...currentUser, available_balance: newBal });
          }
          fetchDashboardData();
        }}
      />

      <CreateContractDrawer
        isOpen={isCreateDrawerOpen}
        onClose={() => setIsCreateDrawerOpen(false)}
        availableBalance={currentUser?.available_balance || 0}
        onOpenAddFunds={() => {
          setIsCreateDrawerOpen(false);
          setIsAddFundsOpen(true);
        }}
        onSuccess={() => {
          fetchDashboardData();
        }}
      />

      <DisputeModal
        isOpen={!!disputeTarget}
        milestone={disputeTarget?.milestone || null}
        contractTitle={disputeTarget?.contract.title}
        onClose={() => setDisputeTarget(null)}
        onSuccess={() => {
          fetchDashboardData();
        }}
      />
    </div>
  );
}
