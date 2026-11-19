"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/ui/Navbar";
import {
  ShieldCheck,
  Zap,
  Lock,
  FileCode,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Layers,
  Scale,
  RefreshCw,
} from "lucide-react";

export default function LandingPage() {
  const [activeTab, setActiveTab] = useState<"buyer" | "freelancer">("buyer");

  return (
    <div className="min-h-screen bg-canvas text-primary flex flex-col selection:bg-cobalt selection:text-white">
      <Navbar />

      {/* Hero Section */}
      <section className="relative pt-20 pb-24 md:pt-28 md:pb-32 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="flex flex-col items-center text-center max-w-4xl mx-auto">
          {/* Status pill tag */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-surface text-xs font-medium text-secondary mb-8 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-cobalt animate-pulse" />
            <span>Protru Protocol v1.0 — Zero-Commission Escrow</span>
          </div>

          {/* Hero Headline */}
          <h1 className="font-display font-bold text-4xl sm:text-6xl md:text-7xl text-primary tracking-display leading-[1.08] max-w-4xl">
            Turn informal handshakes into{" "}
            <span className="relative inline-block text-cobalt">
              guaranteed payouts.
              <svg
                className="absolute -bottom-1 left-0 w-full h-2 text-cobalt/25"
                viewBox="0 0 100 12"
                preserveAspectRatio="none"
              >
                <path d="M0,8 Q50,0 100,8" stroke="currentColor" strokeWidth="3" fill="none" />
              </svg>
            </span>
          </h1>

          {/* Subtext */}
          <p className="mt-6 text-base sm:text-xl text-secondary max-w-2xl font-normal leading-relaxed">
            AI-scoped milestone contracts. Instant Razorpay-backed escrow vaults. Absolute proof of work and zero marketplace cuts.
          </p>

          {/* Action CTAs */}
          <div className="mt-10 flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
            <Link
              href="/auth"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-cobalt text-white font-medium text-sm hover:bg-cobalt-hover transition-all shadow-sm hover:shadow"
            >
              <span>Launch Escrow Protocol</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/dashboard"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-surface border border-border text-primary font-medium text-sm hover:bg-zinc-50 transition-colors shadow-sm"
            >
              <Layers className="w-4 h-4 text-secondary" />
              <span>Explore Live Dashboard</span>
            </Link>
          </div>
        </div>

        {/* Hero Interactive Contract Preview */}
        <div className="mt-16 md:mt-20 max-w-3xl mx-auto w-full">
          <div className="rounded-xl border border-border bg-surface p-6 sm:p-8 shadow-md relative overflow-hidden">
            {/* Header Strip of the Mock Contract */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-border">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded bg-zinc-100 text-zinc-700 border border-border">
                  #PRT-104
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]" />
                  Escrow Locked
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs text-secondary block">Secured Escrow Value</span>
                <span className="font-mono font-bold text-2xl text-primary font-tabular">
                  ₹25,000.00
                </span>
              </div>
            </div>

            {/* Scope & Counterparties */}
            <div className="py-5 space-y-4">
              <div>
                <h3 className="font-display font-bold text-lg text-primary tracking-display">
                  SaaS Brand Identity & Design System Tokens
                </h3>
                <p className="text-sm text-secondary mt-1 leading-relaxed">
                  Generate comprehensive Figma token library, component catalog in React, and SVG asset kit with 2 minor revision cycles.
                </p>
              </div>

              {/* Counterparties grid */}
              <div className="grid grid-cols-2 gap-4 p-3.5 rounded-lg bg-zinc-50 border border-border text-xs">
                <div>
                  <span className="text-secondary font-medium">Buyer / Client</span>
                  <div className="font-mono font-semibold text-primary mt-0.5 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-cobalt" />
                    @apex_studio
                  </div>
                </div>
                <div>
                  <span className="text-secondary font-medium">Freelancer / Specialist</span>
                  <div className="font-mono font-semibold text-primary mt-0.5 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-status-verified" />
                    @neha_design
                  </div>
                </div>
              </div>

              {/* Deliverables Checklist */}
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
                  AI-Verified Milestones
                </span>
                <div className="mt-2 space-y-2">
                  {[
                    "Complete Figma design tokens (Color, Typography, Shadows, Spacing)",
                    "Production-ready React Tailwind UI component templates",
                    "Asset kit export with high-res SVG & optimized SVG sprites",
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

            {/* Interactive Footer Action Bar */}
            <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-secondary">
                <Lock className="w-3.5 h-3.5 text-status-escrow" />
                <span>Vault status: 100% collateralized in SQLite ledger</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded bg-zinc-100 text-secondary border border-border">
                  Deadline: 48h Remaining
                </span>
                <button
                  type="button"
                  className="px-3 py-1.5 rounded-lg bg-cobalt text-white font-medium hover:bg-cobalt-hover transition-colors shadow-sm"
                >
                  Approve & Release (Simulated)
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="bg-primary text-white border-y border-zinc-800 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 text-center divide-y md:divide-y-0 md:divide-x divide-zinc-800">
          <div className="pt-4 md:pt-0">
            <div className="font-mono font-bold text-4xl sm:text-5xl text-white font-tabular">
              44%
            </div>
            <div className="mt-2 text-xs uppercase tracking-wider text-zinc-400 font-medium">
              Freelance Scam & Ghosting Reduction
            </div>
          </div>
          <div className="pt-6 md:pt-0">
            <div className="font-mono font-bold text-4xl sm:text-5xl text-white font-tabular">
              0%
            </div>
            <div className="mt-2 text-xs uppercase tracking-wider text-zinc-400 font-medium">
              Marketplace Commission Deductions
            </div>
          </div>
          <div className="pt-6 md:pt-0">
            <div className="font-mono font-bold text-4xl sm:text-5xl text-white font-tabular">
              Instant
            </div>
            <div className="mt-2 text-xs uppercase tracking-wider text-zinc-400 font-medium">
              UPI & Wallet Direct Settlement
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Protocol Breakdown */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-cobalt">
            Architecture
          </span>
          <h2 className="mt-2 font-display font-bold text-3xl sm:text-4xl text-primary tracking-display">
            How Protru Eliminates Payment Risk
          </h2>
          <p className="mt-4 text-sm sm:text-base text-secondary">
            Three deterministic cryptographic steps replace informal WhatsApp messages and speculative invoices.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Step 1 */}
          <div className="rounded-xl border border-border bg-surface p-8 relative flex flex-col justify-between hover:border-zinc-300 transition-colors shadow-sm">
            <div>
              <div className="font-mono font-bold text-5xl text-cobalt/15 mb-6">
                01
              </div>
              <div className="w-10 h-10 rounded-lg bg-blue-50 text-cobalt flex items-center justify-center mb-5">
                <Sparkles className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-xl text-primary tracking-display mb-3">
                AI Scopes Terms
              </h3>
              <p className="text-sm text-secondary leading-relaxed">
                Paste brief chat notes, voice transcripts, or rough specs. Gemini AI parses them into explicit deliverables, timelines, and payment tranches without legal overhead.
              </p>
            </div>
            <div className="mt-8 pt-4 border-t border-border flex items-center gap-2 text-xs text-secondary">
              <span className="font-mono text-cobalt">Input:</span> Plain English requirements
            </div>
          </div>

          {/* Step 2 */}
          <div className="rounded-xl border border-border bg-surface p-8 relative flex flex-col justify-between hover:border-zinc-300 transition-colors shadow-sm">
            <div>
              <div className="font-mono font-bold text-5xl text-cobalt/15 mb-6">
                02
              </div>
              <div className="w-10 h-10 rounded-lg bg-amber-50 text-status-escrow flex items-center justify-center mb-5">
                <Lock className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-xl text-primary tracking-display mb-3">
                Vault Locks Funds
              </h3>
              <p className="text-sm text-secondary leading-relaxed">
                The buyer funds the contract via Razorpay test mode or wallet balance. Funds are isolated in an irrevocable escrow vault before the freelancer writes a single line of code.
              </p>
            </div>
            <div className="mt-8 pt-4 border-t border-border flex items-center gap-2 text-xs text-secondary">
              <span className="font-mono text-status-escrow">Status:</span> PENDING_ACCEPTANCE
            </div>
          </div>

          {/* Step 3 */}
          <div className="rounded-xl border border-border bg-surface p-8 relative flex flex-col justify-between hover:border-zinc-300 transition-colors shadow-sm">
            <div>
              <div className="font-mono font-bold text-5xl text-cobalt/15 mb-6">
                03
              </div>
              <div className="w-10 h-10 rounded-lg bg-emerald-50 text-status-verified flex items-center justify-center mb-5">
                <Zap className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-xl text-primary tracking-display mb-3">
                Instant Release
              </h3>
              <p className="text-sm text-secondary leading-relaxed">
                Freelancer submits external proof and triggers Release Request. Buyer reviews and clicks Approve. Funds transfer instantaneously to the freelancer’s available balance.
              </p>
            </div>
            <div className="mt-8 pt-4 border-t border-border flex items-center gap-2 text-xs text-secondary">
              <span className="font-mono text-status-verified">Outcome:</span> Zero holding periods
            </div>
          </div>
        </div>
      </section>

      {/* Admin Dispute Mediation featurette */}
      <section className="bg-zinc-100/60 border-t border-border py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto rounded-2xl border border-border bg-surface p-8 sm:p-12 shadow-sm flex flex-col md:flex-row items-center gap-8 justify-between">
          <div className="space-y-4 max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold px-2.5 py-1 rounded bg-rose-50 text-status-disputed border border-rose-200">
              <Scale className="w-3.5 h-3.5" />
              Dispute Resolution Desk
            </div>
            <h3 className="font-display font-bold text-2xl sm:text-3xl text-primary tracking-display">
              Built-in Arbitration For Edge Cases
            </h3>
            <p className="text-sm text-secondary leading-relaxed">
              When expectations diverge, either party can raise a dispute. Disputed escrows pause automatically for human review where neutral adjudicators can release to the freelancer or refund the buyer with 1 click.
            </p>
          </div>
          <Link
            href="/admin"
            className="shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-border bg-surface hover:bg-zinc-50 text-primary font-semibold text-xs tracking-tight transition-colors shadow-sm"
          >
            <span>Preview Dispute Desk</span>
            <ArrowRight className="w-4 h-4 text-secondary" />
          </Link>
        </div>
      </section>

      {/* Final Call to Action */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto text-center w-full">
        <h2 className="font-display font-bold text-3xl sm:text-5xl text-primary tracking-display">
          Start securing your freelance payouts today.
        </h2>
        <p className="mt-4 text-secondary text-sm sm:text-base max-w-xl mx-auto">
          No sign-up fees. No 20% platform taxation. Run local-first or deploy everywhere.
        </p>
        <div className="mt-8 flex justify-center gap-4">
          <Link
            href="/auth"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-lg bg-cobalt text-white font-medium text-sm hover:bg-cobalt-hover transition-colors shadow-sm"
          >
            <span>Create Free Account</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Minimal Architectural Footer */}
      <footer className="mt-auto border-t border-border py-8 px-4 sm:px-6 lg:px-8 bg-surface">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-secondary">
          <div className="flex items-center gap-2">
            <span className="font-display font-bold text-primary">Protru</span>
            <span>—</span>
            <span>Protocol for Trust (Local-First Escrow Prototype)</span>
          </div>
          <div className="flex items-center gap-6 font-mono text-[11px]">
            <Link href="/auth" className="hover:text-primary transition-colors">
              Auth
            </Link>
            <Link href="/dashboard" className="hover:text-primary transition-colors">
              Dashboard
            </Link>
            <Link href="/admin" className="hover:text-primary transition-colors">
              Admin Dispute Desk
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
