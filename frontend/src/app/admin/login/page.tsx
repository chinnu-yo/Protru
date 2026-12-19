"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { setAuth } from "@/lib/auth";
import { User } from "@/types";
import {
  ShieldAlert,
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  Loader2,
  Scale,
  KeyRound,
} from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const data = await api<{ token: string; user: User }>("/admin/login", {
        method: "POST",
        body: {
          email: email.trim(),
          password: password.trim(),
        },
      });

      if (data.user.role !== "admin") {
        throw new Error(
          "Access Denied: This account does not have Dispute Desk Admin privileges."
        );
      }

      setAuth(data.token, data.user);
      router.push("/admin");
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Admin authentication failed. Verify credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  const handlePrefillAdmin = () => {
    setError(null);
    setEmail("admin@protru.in");
    setPassword("admin123");
  };

  return (
    <div className="min-h-screen flex bg-canvas text-primary selection:bg-paytm-cyan selection:text-paytm-navy">
      {/* Left Restricted Arbitrator Panel */}
      <div className="hidden lg:flex lg:w-[460px] xl:w-[520px] bg-[#09090B] text-white p-12 flex-col justify-between relative overflow-hidden border-r border-zinc-800">
        <div className="absolute top-0 right-0 w-96 h-96 opacity-15 pointer-events-none">
          <div className="absolute top-12 right-12 w-64 h-64 border border-rose-500 rounded-full" />
          <div className="absolute top-24 right-24 w-48 h-48 border border-paytm-cyan rounded-full" />
        </div>

        <Link href="/" className="flex items-center gap-2.5 z-10">
          <div className="w-8 h-8 rounded-lg bg-paytm-navy border border-paytm-cyan/40 text-paytm-cyan flex items-center justify-center font-display font-bold text-sm">
            <Scale className="w-4 h-4" />
          </div>
          <span className="font-display font-bold text-xl tracking-display">
            Paytm SafePay · Arbitrator Desk
          </span>
        </Link>

        <div className="space-y-5 z-10 max-w-sm">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-rose-950/70 text-[11px] font-mono text-rose-300 border border-rose-800/60">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Restricted Role: role === &apos;admin&apos;</span>
          </div>

          <h2 className="font-display font-bold text-3xl tracking-display leading-tight">
            Dispute Desk Authentication
          </h2>

          <p className="text-zinc-400 text-sm leading-relaxed">
            Authorized Paytm SafePay arbitrators only. Review AI Co-Judge synthesis and execute binding 0–100% escrow splits on disputed SQLite milestones.
          </p>
        </div>

        <div className="text-xs text-zinc-500 font-mono z-10">
          Protected by JWT Role Guard (403 on non-admin access)
        </div>
      </div>

      {/* Right Admin Login Form */}
      <div className="flex-1 flex flex-col justify-center items-center px-4 sm:px-6 lg:px-12 py-12">
        <div className="w-full max-w-md mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="text-xs font-medium text-secondary hover:text-paytm-navy transition-colors"
            >
              ← Return to Protocol Home
            </Link>
            <Link
              href="/auth"
              className="text-xs font-medium text-secondary hover:text-paytm-navy transition-colors"
            >
              Client / Freelancer Login →
            </Link>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-sm space-y-6">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 text-status-disputed border border-rose-200 text-[11px] font-mono font-semibold mb-3">
                <ShieldAlert className="w-3 h-3" />
                <span>Admin Only Portal</span>
              </div>
              <h1 className="font-display font-bold text-2xl text-primary tracking-display">
                Sign In to Dispute Desk
              </h1>
              <p className="mt-1 text-xs text-secondary">
                Sign in with your arbitrator credentials. Standard client/freelancer accounts are blocked.
              </p>
            </div>

            {error && (
              <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-status-disputed text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="flex-1 font-medium">{error}</div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1.5">
                  Admin Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    placeholder="admin@protru.in"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 bg-surface border border-border rounded-lg text-sm text-primary focus:outline-none focus:ring-2 focus:ring-paytm-cyan/30 focus:border-paytm-navy"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1.5">
                  Admin Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-400 absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 bg-surface border border-border rounded-lg text-sm text-primary focus:outline-none focus:ring-2 focus:ring-paytm-cyan/30 focus:border-paytm-navy"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-lg bg-paytm-navy hover:bg-paytm-navy-hover text-white font-semibold text-sm transition-colors shadow-sm flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-paytm-cyan" />
                    <span>Verifying Admin Role...</span>
                  </>
                ) : (
                  <>
                    <span>Enter Dispute Desk</span>
                    <ArrowRight className="w-4 h-4 text-paytm-cyan" />
                  </>
                )}
              </button>
            </form>

            {/* Seeded Admin Helper (isolated on Admin Login only) */}
            <div className="pt-4 border-t border-border">
              <button
                type="button"
                onClick={handlePrefillAdmin}
                className="w-full p-2.5 rounded-lg border border-dashed border-zinc-300 hover:border-paytm-navy bg-zinc-50 text-left transition-colors flex items-center justify-between text-xs font-mono cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <KeyRound className="w-3.5 h-3.5 text-paytm-navy" />
                  <span className="font-semibold text-paytm-navy">
                    Fill Seeded Arbitrator (admin@protru.in)
                  </span>
                </div>
                <span className="text-[10px] text-secondary">1-click</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
