"use client";

import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/ui/Navbar";
import {
  Zap,
  Lock,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Layers,
  Scale,
  Clock,
  ShieldCheck,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-canvas text-primary flex flex-col selection:bg-paytm-cyan selection:text-paytm-navy">
      <Navbar />

      {/* Hero Section */}
      <section className="relative pt-16 pb-20 md:pt-24 md:pb-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="flex flex-col items-center text-center max-w-4xl mx-auto">
          {/* Paytm-native Hero Pill */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-paytm-cyan/40 bg-[#E0F7FE]/70 text-xs font-semibold text-paytm-navy mb-8 shadow-xs">
            <span className="w-2 h-2 rounded-full bg-paytm-cyan animate-pulse" />
            <span>Paytm SafePay × ProTru — AI-Verified Milestone Escrow</span>
          </div>

          <h1 className="font-display font-bold text-4xl sm:text-6xl md:text-7xl text-primary tracking-display leading-[1.08] max-w-4xl">
            Turn informal handshakes into{" "}
            <span className="relative inline-block text-paytm-navy">
              guaranteed payouts.
              <svg
                className="absolute -bottom-1 left-0 w-full h-2.5 text-paytm-cyan/60"
                viewBox="0 0 100 12"
                preserveAspectRatio="none"
              >
                <path
                  d="M0,8 Q50,0 100,8"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  fill="none"
                />
              </svg>
            </span>
          </h1>

          <p className="mt-6 text-base sm:text-xl text-secondary max-w-2xl font-normal leading-relaxed">
            AI-scoped milestone contracts. Instant Paytm Wallet &amp; UPI Reserve Pay escrow locks. Automated Gemini deliverable verification and zero marketplace commissions.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
            <Link
              href="/auth"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-paytm-navy text-white font-semibold text-sm hover:bg-paytm-navy-hover transition-all shadow-sm"
            >
              <span>Launch Paytm SafePay Escrow</span>
              <ArrowRight className="w-4 h-4 text-paytm-cyan" />
            </Link>
            <Link
              href="/dashboard"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-surface border border-border text-primary font-medium text-sm hover:bg-zinc-50 transition-colors shadow-sm"
            >
              <Layers className="w-4 h-4 text-paytm-navy" />
              <span>Open Live Workspace</span>
            </Link>
          </div>
        </div>

        {/* Interactive Architectural Preview Card */}
        <div className="mt-16 max-w-3xl mx-auto w-full">
          <div className="rounded-xl border border-border bg-surface p-6 sm:p-8 shadow-md relative overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-border">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded bg-zinc-100 text-zinc-700 border border-border">
                  PTM_ESC_104
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#E0F7FE] text-paytm-navy border border-paytm-cyan/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-paytm-cyan" />
                  Paytm Reserve Locked
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs text-secondary block">
                  UPI Reserve Pay Value
                </span>
                <span className="font-mono font-bold text-2xl text-primary font-tabular">
                  ₹25,000.00
                </span>
              </div>
            </div>

            <div className="py-5 space-y-4">
              <div>
                <h3 className="font-display font-bold text-lg text-primary tracking-display">
                  Fintech Brand Identity &amp; Paytm-Ready UI Kit
                </h3>
                <p className="text-sm text-secondary mt-1 leading-relaxed">
                  Structured into binary, AI-verifiable milestones with 48-hour client review windows and automated URL/file auditing.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 p-3.5 rounded-lg bg-zinc-50 border border-border text-xs">
                <div>
                  <span className="text-secondary font-medium">Buyer / Client</span>
                  <div className="font-mono font-semibold text-primary mt-0.5 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-paytm-navy" />
                    @demo_creator
                  </div>
                </div>
                <div>
                  <span className="text-secondary font-medium">Freelancer</span>
                  <div className="font-mono font-semibold text-primary mt-0.5 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-paytm-cyan" />
                    @alex
                  </div>
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
                  Gemini AI Audit Verification (Score ≥ 80)
                </span>
                <div className="mt-2 space-y-2">
                  {[
                    "Publicly accessible staging URL verified via live HTML extraction",
                    "Primary CTA, INR pricing, and responsive layout confirmed",
                    "WCAG contrast & vector SVG assets validated (Score: 91/100)",
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 text-xs text-primary bg-surface border border-border p-2.5 rounded-md"
                    >
                      <CheckCircle2 className="w-4 h-4 text-status-verified shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-secondary">
                <Lock className="w-3.5 h-3.5 text-paytm-navy" />
                <span>Held in Paytm Wallet / UPI Reserve Pay ledger</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded bg-[#E0F7FE]/70 text-paytm-navy font-mono font-medium inline-flex items-center gap-1">
                  <Clock className="w-3 h-3 text-paytm-cyan" />
                  48h Auto-Release Window
                </span>
                <Link
                  href="/dashboard"
                  className="px-3 py-1.5 rounded-lg bg-paytm-navy text-white font-semibold hover:bg-paytm-navy-hover transition-colors shadow-xs"
                >
                  Inspect Live Ledger
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Bar (Paytm Navy) */}
      <section className="bg-paytm-navy text-white border-y border-paytm-navy py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 text-center divide-y md:divide-y-0 md:divide-x divide-white/15">
          <div className="pt-4 md:pt-0">
            <div className="font-mono font-bold text-4xl sm:text-5xl text-paytm-cyan font-tabular">
              ≥ 80/100
            </div>
            <div className="mt-2 text-xs uppercase tracking-wider text-zinc-200 font-medium">
              Gemini AI Deliverable Gate Score
            </div>
          </div>
          <div className="pt-6 md:pt-0">
            <div className="font-mono font-bold text-4xl sm:text-5xl text-white font-tabular">
              48 hrs
            </div>
            <div className="mt-2 text-xs uppercase tracking-wider text-zinc-200 font-medium">
              Guaranteed Anti-Ghosting Auto-Release
            </div>
          </div>
          <div className="pt-6 md:pt-0">
            <div className="font-mono font-bold text-4xl sm:text-5xl text-paytm-cyan font-tabular">
              0%
            </div>
            <div className="mt-2 text-xs uppercase tracking-wider text-zinc-200 font-medium">
              Commission via Paytm UPI Reserve Pay
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Protocol Breakdown */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-paytm-cyan">
            Paytm SafePay Architecture
          </span>
          <h2 className="mt-2 font-display font-bold text-3xl sm:text-4xl text-primary tracking-display">
            AI-Verified Escrow from Brief to Payout
          </h2>
          <p className="mt-4 text-sm sm:text-base text-secondary">
            Three deterministic steps replace WhatsApp guesswork, scope creep, and ghosted invoices across India.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="rounded-xl border border-border bg-surface p-8 flex flex-col justify-between shadow-sm">
            <div>
              <div className="font-mono font-bold text-5xl text-paytm-navy/10 mb-5">
                01
              </div>
              <div className="w-10 h-10 rounded-lg bg-[#E0F7FE] text-paytm-navy flex items-center justify-center mb-5">
                <Sparkles className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-xl text-primary tracking-display mb-3">
                AI Scopes Milestones
              </h3>
              <p className="text-sm text-secondary leading-relaxed">
                Enter an English or Hinglish brief + INR budget. Gemini generates weighted milestones summing to 100% with binary acceptance checkboxes.
              </p>
            </div>
            <div className="mt-8 pt-4 border-t border-border text-xs text-secondary font-mono">
              Powered by gemini-2.5-flash
            </div>
          </div>

          <div className="rounded-xl border border-border bg-surface p-8 flex flex-col justify-between shadow-sm">
            <div>
              <div className="font-mono font-bold text-5xl text-paytm-navy/10 mb-5">
                02
              </div>
              <div className="w-10 h-10 rounded-lg bg-amber-50 text-status-escrow flex items-center justify-center mb-5">
                <Lock className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-xl text-primary tracking-display mb-3">
                Paytm Reserve Locks Funds
              </h3>
              <p className="text-sm text-secondary leading-relaxed">
                Client locks total INR inside the simulated Paytm Wallet &amp; UPI Reserve Pay ledger (`PTM_ESC_...`) before milestone work begins.
              </p>
            </div>
            <div className="mt-8 pt-4 border-t border-border text-xs text-secondary font-mono">
              Status: LOCKED → AI_AUDITING
            </div>
          </div>

          <div className="rounded-xl border border-border bg-surface p-8 flex flex-col justify-between shadow-sm">
            <div>
              <div className="font-mono font-bold text-5xl text-paytm-navy/10 mb-5">
                03
              </div>
              <div className="w-10 h-10 rounded-lg bg-emerald-50 text-status-verified flex items-center justify-center mb-5">
                <Zap className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-xl text-primary tracking-display mb-3">
                AI Audit &amp; 48h Release
              </h3>
              <p className="text-sm text-secondary leading-relaxed">
                Freelancer submits a live URL or PDF/DOCX/Image. If AI scores ≥ 80/100, a 48h buyer review timer begins before auto-release to Paytm Wallet.
              </p>
            </div>
            <div className="mt-8 pt-4 border-t border-border text-xs text-secondary font-mono">
              Outcome: AWAITING_BUYER → RELEASED
            </div>
          </div>
        </div>
      </section>

      {/* AI Co-Judge Featurette */}
      <section className="bg-zinc-100/60 border-t border-border py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto rounded-2xl border border-border bg-surface p-8 sm:p-10 shadow-sm flex flex-col md:flex-row items-center gap-8 justify-between">
          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold px-2.5 py-1 rounded bg-rose-50 text-status-disputed border border-rose-200">
              <Scale className="w-3.5 h-3.5" />
              AI Co-Judge + Human Split Desk
            </div>
            <h3 className="font-display font-bold text-2xl sm:text-3xl text-primary tracking-display">
              Fair 0–100% Split Arbitration for Edge Cases
            </h3>
            <p className="text-sm text-secondary leading-relaxed">
              When a milestone is disputed, Gemini automatically analyzes the agreement, audit score, and both parties&apos; claims to propose a percentage split—which an admin confirms via an interactive slider.
            </p>
          </div>
          <Link
            href="/admin/login"
            className="shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-paytm-navy hover:bg-paytm-navy-hover text-white font-semibold text-xs transition-colors shadow-sm"
          >
            <ShieldCheck className="w-4 h-4 text-paytm-cyan" />
            <span>Arbitrator Portal</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      <footer className="mt-auto border-t border-border py-8 px-4 sm:px-6 lg:px-8 bg-surface">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-secondary">
          <div className="flex items-center gap-2">
            <span className="font-display font-bold text-paytm-navy">
              Paytm SafePay × ProTru
            </span>
            <span>—</span>
            <span>AI-Verified Milestone Escrow (Local SQLite Prototype)</span>
          </div>
          <div className="flex items-center gap-6 font-mono text-[11px]">
            <Link href="/auth" className="hover:text-paytm-navy transition-colors">
              Auth
            </Link>
            <Link href="/dashboard" className="hover:text-paytm-navy transition-colors">
              Workspace
            </Link>
            <Link href="/admin/login" className="hover:text-paytm-navy transition-colors">
              Arbitrator Sign-In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
