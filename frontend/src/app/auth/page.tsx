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
  User as UserIcon,
  ArrowRight,
  AlertCircle,
  Loader2,
  Sparkles,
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
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Authentication failed. Please check your credentials.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemoFill = (targetRole: "buyer" | "freelancer") => {
    if (targetRole === "buyer") {
      setUsername("alex_client");
      setEmail("alex@apexstudio.io");
      setPassword("password123");
    } else {
      setUsername("neha_dev");
      setEmail("neha@freelance.co");
      setPassword("password123");
    }
  };

  return (
    <div className="min-h-screen flex bg-canvas text-primary selection:bg-cobalt selection:text-white">
      {/* Left Obsidian Branding Panel (Desktop Only) */}
      <div className="hidden lg:flex lg:w-[480px] xl:w-[540px] bg-primary text-white p-12 flex-col justify-between relative overflow-hidden border-r border-zinc-800">
        {/* Subtle geometric lines */}
        <div className="absolute top-0 right-0 w-96 h-96 opacity-10 pointer-events-none">
          <div className="absolute top-12 right-12 w-64 h-64 border border-white/20 rounded-full" />
          <div className="absolute top-24 right-24 w-48 h-48 border border-white/40 rounded-full" />
        </div>

        {/* Top Logo */}
        <Link href="/" className="flex items-center gap-2.5 z-10">
          <div className="w-8 h-8 rounded-lg bg-cobalt text-white flex items-center justify-center font-display font-bold text-sm tracking-tight shadow-sm">
            P
          </div>
          <span className="font-display font-bold text-xl tracking-display">
            Protru
          </span>
        </Link>

        {/* Center Mission Statement */}
        <div className="space-y-6 z-10 max-w-sm">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-zinc-800/80 text-[11px] font-mono text-zinc-300 border border-zinc-700">
            <ShieldCheck className="w-3.5 h-3.5 text-cobalt" />
            <span>Zero Trust Architecture</span>
          </div>

          <h2 className="font-display font-bold text-3xl xl:text-4xl tracking-display leading-tight">
            Fair work deserves deterministic escrow.
          </h2>

          <p className="text-zinc-400 text-sm leading-relaxed">
            Eliminate non-payment risk and scope creep with structured milestones verified by Gemini and backed by local-first escrow vaults.
          </p>

          <div className="pt-4 border-t border-zinc-800 flex items-center gap-6 text-xs text-zinc-400">
            <div>
              <span className="font-mono font-bold text-white block text-sm">100%</span>
              <span>Local-first DB</span>
            </div>
            <div>
              <span className="font-mono font-bold text-white block text-sm">0%</span>
              <span>Commission</span>
            </div>
            <div>
              <span className="font-mono font-bold text-white block text-sm">Instant</span>
              <span>Resolution</span>
            </div>
          </div>
        </div>

        {/* Bottom copyright */}
        <div className="text-xs text-zinc-500 font-mono z-10">
          © 2026 Protru. Built for precision.
        </div>
      </div>

      {/* Right Form Container */}
      <div className="flex-1 flex flex-col justify-center items-center px-4 sm:px-6 lg:px-12 py-12">
        <div className="w-full max-w-md mx-auto">
          {/* Mobile Back / Logo */}
          <div className="lg:hidden flex items-center justify-between mb-8">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-md bg-primary text-white flex items-center justify-center font-display font-bold text-xs">
                P
              </div>
              <span className="font-display font-bold text-lg tracking-display">
                Protru
              </span>
            </Link>
            <Link href="/" className="text-xs text-secondary hover:text-primary">
              ← Return Home
            </Link>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex border-b border-border mb-8">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`pb-3 text-sm font-medium transition-colors relative flex-1 text-center ${
                mode === "login"
                  ? "text-primary font-semibold"
                  : "text-secondary hover:text-primary"
              }`}
            >
              Sign In
              {mode === "login" && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-cobalt" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`pb-3 text-sm font-medium transition-colors relative flex-1 text-center ${
                mode === "register"
                  ? "text-primary font-semibold"
                  : "text-secondary hover:text-primary"
              }`}
            >
              Create Account
              {mode === "register" && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-cobalt" />
              )}
            </button>
          </div>

          {/* Heading */}
          <div className="mb-6">
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-primary tracking-display">
              {mode === "login" ? "Welcome back" : "Open Escrow Account"}
            </h1>
            <p className="mt-1 text-sm text-secondary">
              {mode === "login"
                ? "Enter your credentials to access your contracts and wallet."
                : "Dual-role account. You can act as Buyer or Freelancer on any contract."}
            </p>
          </div>

          {/* Error Message banner */}
          {error && (
            <div className="mb-6 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-status-disputed text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{error}</div>
            </div>
          )}

          {/* Form */}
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
                    placeholder="alex_dev"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full pl-8 pr-3 py-2.5 bg-surface border border-border rounded-lg text-sm text-primary placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-cobalt/20 focus:border-cobalt transition-colors font-mono"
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
                  placeholder="alex@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-surface border border-border rounded-lg text-sm text-primary placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-cobalt/20 focus:border-cobalt transition-colors"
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
                  className="w-full pl-9 pr-3 py-2.5 bg-surface border border-border rounded-lg text-sm text-primary placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-cobalt/20 focus:border-cobalt transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-4 rounded-lg bg-cobalt hover:bg-cobalt-hover text-white font-medium text-sm transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <span>{mode === "login" ? "Sign In to Dashboard" : "Register & Start Vault"}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Pre-fill for instant evaluation / testing */}
          <div className="mt-8 pt-6 border-t border-border">
            <div className="flex items-center justify-between text-xs text-secondary mb-3">
              <span className="font-semibold uppercase tracking-wider text-[10px]">
                Quick Demo Fill
              </span>
              <span className="text-[11px] text-zinc-400 font-mono">1-click test fill</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleDemoFill("buyer")}
                className="p-2 rounded border border-border bg-surface hover:bg-zinc-50 text-left transition-colors font-mono"
              >
                <div className="font-bold text-primary">@alex_client</div>
                <div className="text-[10px] text-secondary">Buyer Persona</div>
              </button>
              <button
                type="button"
                onClick={() => handleDemoFill("freelancer")}
                className="p-2 rounded border border-border bg-surface hover:bg-zinc-50 text-left transition-colors font-mono"
              >
                <div className="font-bold text-primary">@neha_dev</div>
                <div className="text-[10px] text-secondary">Freelancer Persona</div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
