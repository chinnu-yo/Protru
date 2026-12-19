"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { setAuth } from "@/lib/auth";
import { User } from "@/types";
import {
  ShieldCheck,
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  Loader2,
} from "lucide-react";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === "register") {
        if (!username.trim() || !email.trim() || !password.trim()) {
          throw new Error("All fields are required.");
        }
        const data = await api<{ token: string; user: User }>("/auth/register", {
          method: "POST",
          body: {
            username: username.trim().toLowerCase().replace(/^@/, ""),
            email: email.trim(),
            password: password.trim(),
          },
        });
        setAuth(data.token, data.user);
      } else {
        if (!email.trim() || !password.trim()) {
          throw new Error("Email and password are required.");
        }
        const data = await api<{ token: string; user: User }>("/auth/login", {
          method: "POST",
          body: {
            email: email.trim(),
            password: password.trim(),
          },
        });
        setAuth(data.token, data.user);
      }

      router.push("/dashboard");
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Authentication failed. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDemoFill = (targetRole: "buyer" | "freelancer" | "studio") => {
    setMode("login");
    setError(null);
    if (targetRole === "buyer") {
      setEmail("demo@protru.in");
      setPassword("password123");
    } else if (targetRole === "freelancer") {
      setEmail("alex@protru.in");
      setPassword("123456");
    } else {
      setEmail("priya@protru.in");
      setPassword("123456");
    }
  };

  return (
    <div className="min-h-screen flex bg-canvas text-primary selection:bg-paytm-cyan selection:text-paytm-navy">
      {/* Left Paytm Navy Branding Panel */}
      <div className="hidden lg:flex lg:w-[480px] xl:w-[540px] bg-paytm-navy text-white p-12 flex-col justify-between relative overflow-hidden border-r border-paytm-navy">
        <div className="absolute top-0 right-0 w-96 h-96 opacity-15 pointer-events-none">
          <div className="absolute top-12 right-12 w-64 h-64 border border-paytm-cyan rounded-full" />
          <div className="absolute top-24 right-24 w-48 h-48 border border-white/50 rounded-full" />
        </div>

        <Link href="/" className="flex items-center gap-2.5 z-10">
          <div className="w-8 h-8 rounded-lg bg-paytm-cyan text-paytm-navy flex items-center justify-center font-display font-bold text-sm tracking-tight shadow-sm">
            P
          </div>
          <span className="font-display font-bold text-xl tracking-display">
            Paytm SafePay × ProTru
          </span>
        </Link>

        <div className="space-y-6 z-10 max-w-sm">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/10 text-[11px] font-mono text-paytm-cyan border border-white/15">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>AI-Verified Milestone Escrow</span>
          </div>

          <h2 className="font-display font-bold text-3xl xl:text-4xl tracking-display leading-tight">
            Fair work deserves deterministic escrow.
          </h2>

          <p className="text-zinc-300 text-sm leading-relaxed">
            Eliminate non-payment risk and scope creep with Gemini-audited milestones backed by simulated Paytm Wallet &amp; UPI Reserve Pay vaults.
          </p>

          <div className="pt-4 border-t border-white/15 flex items-center gap-6 text-xs text-zinc-300">
            <div>
              <span className="font-mono font-bold text-paytm-cyan block text-sm">
                ≥ 80/100
              </span>
              <span>AI Audit Gate</span>
            </div>
            <div>
              <span className="font-mono font-bold text-white block text-sm">48h</span>
              <span>Auto-Release</span>
            </div>
            <div>
              <span className="font-mono font-bold text-paytm-cyan block text-sm">
                0%
              </span>
              <span>Platform Cut</span>
            </div>
          </div>
        </div>

        <div className="text-xs text-zinc-400 font-mono z-10">
          Paytm SafePay × ProTru · Hackathon Demo Build
        </div>
      </div>

      {/* Right Form Container */}
      <div className="flex-1 flex flex-col justify-center items-center px-4 sm:px-6 lg:px-12 py-12">
        <div className="w-full max-w-md mx-auto">
          <div className="lg:hidden flex items-center justify-between mb-8">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-md bg-paytm-navy text-white flex items-center justify-center font-display font-bold text-xs">
                P
              </div>
              <span className="font-display font-bold text-lg text-paytm-navy tracking-display">
                Paytm SafePay × ProTru
              </span>
            </Link>
            <Link href="/" className="text-xs text-secondary hover:text-primary">
              ← Home
            </Link>
          </div>

          <div className="flex border-b border-border mb-8">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`pb-3 text-sm font-medium transition-colors relative flex-1 text-center cursor-pointer ${
                mode === "login"
                  ? "text-paytm-navy font-semibold"
                  : "text-secondary hover:text-primary"
              }`}
            >
              Sign In
              {mode === "login" && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-paytm-cyan" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`pb-3 text-sm font-medium transition-colors relative flex-1 text-center cursor-pointer ${
                mode === "register"
                  ? "text-paytm-navy font-semibold"
                  : "text-secondary hover:text-primary"
              }`}
            >
              Create Account
              {mode === "register" && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-paytm-cyan" />
              )}
            </button>
          </div>

          <div className="mb-6">
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-primary tracking-display">
              {mode === "login" ? "Welcome back" : "Open Paytm SafePay Vault"}
            </h1>
            <p className="mt-1 text-sm text-secondary">
              {mode === "login"
                ? "Sign in to manage your Paytm Reserve milestones & AI audits."
                : "Dual-role account. Act as Client or Freelancer on any agreement."}
            </p>
          </div>

          {error && (
            <div className="mb-6 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-status-disputed text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{error}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1.5">
                  Username (Unique Handle)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-400 text-xs font-mono">
                    @
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="rohan_dev"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full pl-8 pr-3 py-2.5 bg-surface border border-border rounded-lg text-sm text-primary placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-paytm-cyan/30 focus:border-paytm-navy font-mono"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  placeholder="demo@protru.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-surface border border-border rounded-lg text-sm text-primary placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-paytm-cyan/30 focus:border-paytm-navy"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-zinc-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-surface border border-border rounded-lg text-sm text-primary placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-paytm-cyan/30 focus:border-paytm-navy"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-4 rounded-lg bg-paytm-navy hover:bg-paytm-navy-hover text-white font-semibold text-sm transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-paytm-cyan" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>
                    {mode === "login"
                      ? "Sign In to Workspace"
                      : "Register & Open Paytm Vault"}
                  </span>
                  <ArrowRight className="w-4 h-4 text-paytm-cyan" />
                </>
              )}
            </button>
          </form>

          {/* 1-Click Demo Credentials from Seeded SQLite DB */}
          <div className="mt-8 pt-6 border-t border-border">
            <div className="flex items-center justify-between text-xs text-secondary mb-3">
              <span className="font-semibold uppercase tracking-wider text-[10px]">
                Seeded Hackathon Accounts
              </span>
              <span className="text-[11px] text-zinc-400 font-mono">
                1-click prefill
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleDemoFill("buyer")}
                className="p-2.5 rounded-lg border border-border bg-surface hover:border-paytm-navy text-left transition-colors font-mono cursor-pointer"
              >
                <div className="font-bold text-paytm-navy">@demo_creator</div>
                <div className="text-[10px] text-secondary">Client (₹45k)</div>
              </button>
              <button
                type="button"
                onClick={() => handleDemoFill("freelancer")}
                className="p-2.5 rounded-lg border border-border bg-surface hover:border-paytm-cyan text-left transition-colors font-mono cursor-pointer"
              >
                <div className="font-bold text-primary">@alex</div>
                <div className="text-[10px] text-secondary">Freelancer</div>
              </button>
              <button
                type="button"
                onClick={() => handleDemoFill("studio")}
                className="p-2.5 rounded-lg border border-border bg-surface hover:border-paytm-cyan text-left transition-colors font-mono cursor-pointer"
              >
                <div className="font-bold text-primary">@priya_studio</div>
                <div className="text-[10px] text-secondary">Brand Studio</div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
