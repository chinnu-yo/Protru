"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getUser, clearAuth } from "@/lib/auth";
import { User } from "@/types";
import { LogOut, ArrowRight, LayoutDashboard, ShieldAlert } from "lucide-react";

export function Navbar() {
  const [user, setUser] = useState<User | null>(null);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    setUser(getUser());
  }, [pathname]);

  const isAdmin = user?.role === "admin";

  const handleLogout = () => {
    clearAuth();
    setUser(null);
    router.push(pathname?.startsWith("/admin") ? "/admin/login" : "/auth");
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-surface/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo — Paytm SafePay x ProTru */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-paytm-navy text-white flex items-center justify-center font-display font-bold text-sm tracking-tight shadow-sm group-hover:bg-paytm-cyan group-hover:text-paytm-navy transition-colors">
            P
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 leading-none">
              <span className="font-display font-bold text-lg text-paytm-navy tracking-display">
                Paytm SafePay
              </span>
              <span className="text-zinc-300 font-light">×</span>
              <span className="font-display font-bold text-lg text-primary tracking-display">
                ProTru
              </span>
            </div>
            <span className="text-[10px] uppercase font-mono tracking-wider text-paytm-cyan font-semibold mt-0.5">
              AI-Verified Milestone Escrow
            </span>
          </div>
        </Link>

        {/* Center Navigation Links (Dispute Desk ONLY visible to role === 'admin') */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-secondary">
          <Link
            href="/"
            className={`hover:text-paytm-navy transition-colors ${
              pathname === "/" ? "text-paytm-navy font-semibold" : ""
            }`}
          >
            Protocol
          </Link>
          <Link
            href="/dashboard"
            className={`hover:text-paytm-navy transition-colors ${
              pathname === "/dashboard" ? "text-paytm-navy font-semibold" : ""
            }`}
          >
            Escrow Workspace
          </Link>
          {isAdmin && (
            <Link
              href="/admin"
              className={`hover:text-paytm-navy transition-colors flex items-center gap-1.5 ${
                pathname === "/admin" ? "text-paytm-navy font-semibold" : ""
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 text-status-disputed" />
              Dispute Desk
            </Link>
          )}
        </nav>

        {/* Right Action Area */}
        <div className="flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-3">
              <Link
                href={isAdmin ? "/admin" : "/dashboard"}
                className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200/80 border border-border text-xs font-medium text-primary transition-colors"
              >
                <div
                  className={`w-2 h-2 rounded-full ${
                    isAdmin ? "bg-status-disputed" : "bg-paytm-cyan"
                  }`}
                />
                <span className="font-mono">@{user.username}</span>
                {isAdmin && (
                  <span className="font-mono text-[9px] uppercase px-1.5 py-0.2 rounded bg-rose-100 text-status-disputed font-bold">
                    ADMIN
                  </span>
                )}
              </Link>

              <Link
                href={isAdmin ? "/admin" : "/dashboard"}
                className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-paytm-navy text-white hover:bg-paytm-navy-hover transition-colors shadow-sm"
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-paytm-cyan" />
                <span>{isAdmin ? "Dispute Desk" : "Dashboard"}</span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                className="p-1.5 text-secondary hover:text-primary hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                href="/auth"
                className="text-xs font-medium text-secondary hover:text-primary px-3 py-2 transition-colors"
              >
                Sign In
              </Link>
              <Link
                href="/auth"
                className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-lg bg-paytm-navy text-white hover:bg-paytm-navy-hover transition-colors shadow-sm"
              >
                <span>Get Started</span>
                <ArrowRight className="w-3.5 h-3.5 text-paytm-cyan" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
