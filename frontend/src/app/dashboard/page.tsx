"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { getUser, clearAuth, setAuth } from "@/lib/auth";
import { Contract, User } from "@/types";
import { Navbar } from "@/components/ui/Navbar";
import { WalletStrip } from "@/components/dashboard/WalletStrip";
import { AddFundsModal } from "@/components/dashboard/AddFundsModal";
import { CreateContractDrawer } from "@/components/dashboard/CreateContractDrawer";
import { ContractCard } from "@/components/dashboard/ContractCard";
import { DisputeModal } from "@/components/dashboard/DisputeModal";
import {
  Plus,
  CreditCard,
  ShieldAlert,
  ArrowRight,
  Layers,
  Inbox,
  Send,
  CheckCircle2,
  RefreshCw,
  Loader2,
  FileText,
} from "lucide-react";

export default function DashboardPage() {
  const router = useRouter();

  // Current session user
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Contracts data
  const [asBuyer, setAsBuyer] = useState<Contract[]>([]);
  const [asFreelancer, setAsFreelancer] = useState<Contract[]>([]);
  const [activeTab, setActiveTab] = useState<"buyer" | "freelancer" | "completed">("buyer");

  // UI Modal states
  const [isAddFundsOpen, setIsAddFundsOpen] = useState(false);
  const [isCreateDrawerOpen, setIsCreateDrawerOpen] = useState(false);
  const [disputeContract, setDisputeContract] = useState<Contract | null>(null);

  // Fetch updated user info and contracts
  const fetchDashboardData = useCallback(async () => {
    try {
      // 1. Fetch user profile
      const userRes = await api<User>("/users/me").catch(() => null);
      if (userRes) {
        setCurrentUser(userRes);
        const token = localStorage.getItem("protru_token") || "";
        setAuth(token, userRes);
      }

      // 2. Fetch contracts
      const contractsRes = await api<{
        as_buyer: Contract[];
        as_freelancer: Contract[];
      }>("/contracts").catch(() => ({ as_buyer: [], as_freelancer: [] }));

      const buyerList = contractsRes.as_buyer || [];
      const freelancerList = contractsRes.as_freelancer || [];

      setAsBuyer(buyerList);
      setAsFreelancer(freelancerList);

      // If user has 0 buyer contracts and > 0 freelancer contracts, auto-select the As Freelancer tab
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

  // Handle contract action triggers (accept, reject, request-release, approve-release)
  const handleContractAction = async (action: string, contract: Contract) => {
    try {
      await api(`/contracts/${contract.id}/${action}`, { method: "POST" });
      await fetchDashboardData();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : `Failed to execute ${action}`);
    }
  };

  // Filtered lists for the tabs
  const buyerActiveContracts = asBuyer.filter(
    (c) => c.status !== "COMPLETED" && c.status !== "REJECTED" && !c.status.startsWith("RESOLVED_")
  );

  const freelancerActiveContracts = asFreelancer.filter(
    (c) => c.status !== "COMPLETED" && c.status !== "REJECTED" && !c.status.startsWith("RESOLVED_")
  );

  const pendingIncomingCount = asFreelancer.filter(
    (c) => c.status === "PENDING_ACCEPTANCE"
  ).length;

  const completedOrDisputedContracts = [
    ...asBuyer.filter(
      (c) =>
        c.status === "COMPLETED" ||
        c.status === "DISPUTED" ||
        c.status === "REJECTED" ||
        c.status.startsWith("RESOLVED_")
    ),
    ...asFreelancer.filter(
      (c) =>
        c.status === "COMPLETED" ||
        c.status === "DISPUTED" ||
        c.status === "REJECTED" ||
        c.status.startsWith("RESOLVED_")
    ),
  ].filter(
    (c, idx, self) => self.findIndex((item) => item.id === c.id) === idx
  );

  const currentTabList =
    activeTab === "buyer"
      ? buyerActiveContracts
      : activeTab === "freelancer"
      ? freelancerActiveContracts
      : completedOrDisputedContracts;

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex flex-col justify-center items-center text-secondary">
        <Loader2 className="w-8 h-8 animate-spin text-cobalt" />
        <span className="mt-3 text-xs font-mono">Synchronizing Local Escrow Ledger...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas text-primary flex flex-col selection:bg-cobalt selection:text-white">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-8">
        {/* Top Header Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-display font-bold text-2xl sm:text-3xl text-primary tracking-display">
                Escrow Workspace
              </h1>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-100 border border-border text-xs font-mono font-medium text-primary">
                <span className="w-2 h-2 rounded-full bg-status-verified" />
                <span>@{currentUser?.username}</span>
              </div>
            </div>
            <p className="mt-1 text-xs text-secondary">
              Dual-role client and contractor wallet. Zero platform fees applied.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setRefreshing(true);
                fetchDashboardData();
              }}
              title="Refresh ledger state"
              className="p-2.5 rounded-lg border border-border bg-surface hover:bg-zinc-50 text-secondary hover:text-primary transition-colors shadow-sm"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin text-cobalt" : ""}`} />
            </button>

            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-border bg-surface hover:bg-zinc-50 text-xs font-medium text-secondary hover:text-primary transition-colors shadow-sm"
            >
              <ShieldAlert className="w-4 h-4 text-status-disputed" />
              <span>Admin Desk</span>
            </Link>

            <button
              type="button"
              onClick={() => setIsAddFundsOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-surface border border-border hover:border-zinc-300 text-xs font-semibold text-primary transition-colors shadow-sm"
            >
              <CreditCard className="w-4 h-4 text-cobalt" />
              <span>Add Funds</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCreateDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-cobalt hover:bg-cobalt-hover text-white text-xs font-semibold transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Create AI Contract</span>
            </button>
          </div>
        </div>

        {/* Live Wallet Strip (Available, Escrow Locked, Total Earned) */}
        <section>
          <WalletStrip
            availableBalance={currentUser?.available_balance || 0}
            escrowLocked={currentUser?.escrow_locked || 0}
            totalEarned={currentUser?.total_earned || 0}
            onOpenAddFunds={() => setIsAddFundsOpen(true)}
          />
        </section>

        {/* Prominent Notification Banner for Incoming Requests */}
        {pendingIncomingCount > 0 && (
          <div className="p-4 rounded-xl border border-amber-200 bg-[#FEF3C7]/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm animate-in fade-in duration-150">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#FEF3C7] border border-[#FDE68A] text-[#D97706] flex items-center justify-center shrink-0">
                <Inbox className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-primary flex items-center gap-2">
                  <span>
                    {pendingIncomingCount} Incoming Contract{pendingIncomingCount > 1 ? "s" : ""} Awaiting Your Response
                  </span>
                  <span className="w-2 h-2 rounded-full bg-[#D97706] animate-pulse" />
                </div>
                <p className="text-[11px] text-zinc-600 mt-0.5">
                  Pre-locked escrow funds ready. Accept the contract to enter work in progress or reject to refund the client.
                </p>
              </div>
            </div>
            {activeTab !== "freelancer" && (
              <button
                type="button"
                onClick={() => setActiveTab("freelancer")}
                className="px-3.5 py-2 rounded-lg bg-[#D97706] hover:bg-amber-700 text-white text-xs font-semibold transition-colors shrink-0 shadow-sm"
              >
                View Incoming Requests
              </button>
            )}
          </div>
        )}

        {/* Contract Ledger Section */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {/* Tabs */}
            <div className="flex items-center p-1 rounded-xl bg-zinc-100 border border-border text-xs font-medium w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setActiveTab("buyer")}
                className={`flex-1 sm:flex-none px-4 py-2 rounded-lg transition-all flex items-center justify-center gap-2 ${
                  activeTab === "buyer"
                    ? "bg-surface text-primary font-semibold shadow-sm"
                    : "text-secondary hover:text-primary"
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>As Client (Outgoing)</span>
                <span className="font-mono text-[10px] px-1.5 py-0.2 rounded-full bg-zinc-200/60 text-secondary">
                  {buyerActiveContracts.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("freelancer")}
                className={`flex-1 sm:flex-none px-4 py-2 rounded-lg transition-all flex items-center justify-center gap-2 ${
                  activeTab === "freelancer"
                    ? "bg-surface text-primary font-semibold shadow-sm"
                    : "text-secondary hover:text-primary"
                }`}
              >
                <Inbox className="w-3.5 h-3.5" />
                <span>As Freelancer (Incoming)</span>
                <span className="font-mono text-[10px] px-1.5 py-0.2 rounded-full bg-zinc-200/60 text-secondary">
                  {freelancerActiveContracts.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("completed")}
                className={`flex-1 sm:flex-none px-4 py-2 rounded-lg transition-all flex items-center justify-center gap-2 ${
                  activeTab === "completed"
                    ? "bg-surface text-primary font-semibold shadow-sm"
                    : "text-secondary hover:text-primary"
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Resolved & History</span>
                <span className="font-mono text-[10px] px-1.5 py-0.2 rounded-full bg-zinc-200/60 text-secondary">
                  {completedOrDisputedContracts.length}
                </span>
              </button>
            </div>

            <div className="text-xs text-secondary font-mono">
              Showing {currentTabList.length} recorded contracts
            </div>
          </div>

          {/* Ledger Contract Cards Grid / List */}
          {currentTabList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center max-w-xl mx-auto space-y-4">
              <div className="w-12 h-12 rounded-full bg-zinc-100 text-zinc-400 flex items-center justify-center mx-auto">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="font-display font-bold text-lg text-primary tracking-display">
                No active contracts in this view
              </h3>
              <p className="text-xs text-secondary leading-relaxed max-w-md mx-auto">
                {activeTab === "buyer"
                  ? "You haven't locked funds into any outgoing contracts yet. Click '+ Create AI Contract' to scope and fund your first project."
                  : activeTab === "freelancer"
                  ? "No incoming project requests for your username handle. When a buyer enters your handle, it will appear here for acceptance."
                  : "No completed, rejected, or disputed contracts recorded in the local ledger."}
              </p>
              {activeTab === "buyer" && (
                <button
                  type="button"
                  onClick={() => setIsCreateDrawerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cobalt text-white text-xs font-semibold hover:bg-cobalt-hover transition-colors shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Start New AI Contract</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {currentTabList.map((contract) => (
                <ContractCard
                  key={contract.id}
                  contract={contract}
                  currentUserId={currentUser?.id || 0}
                  currentUsername={currentUser?.username || ""}
                  onAction={handleContractAction}
                  onOpenDispute={(c) => setDisputeContract(c)}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Modals & Slide-overs */}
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
        isOpen={!!disputeContract}
        contract={disputeContract}
        onClose={() => setDisputeContract(null)}
        onSuccess={() => {
          fetchDashboardData();
        }}
      />
    </div>
  );
}
