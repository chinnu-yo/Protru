"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getUser, clearAuth } from "@/lib/auth";
import { User } from "@/types";
import { ShieldCheck, LogOut, ArrowRight, LayoutDashboard, ShieldAlert } from "lucide-react";

export function Navbar() {
  const [user, setUser] = useState<User | null>(null);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    setUser(getUser());
  }, [pathname]);

  const handleLogout = () => {
    clearAuth();
    setUser(null);
    router.push("/auth");
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-surface/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center font-display font-bold text-sm tracking-tight shadow-sm group-hover:bg-cobalt transition-colors">
            P
          </div>
          <div className="flex flex-col">
            <span className="font-display font-bold text-lg text-primary tracking-display leading-none">
              Protru
            </span>
            <span className="text-[10px] uppercase font-mono tracking-wider text-secondary">
              Protocol for Trust
            </span>
          </div>
        </Link>

        {/* Center / Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-secondary">
          <Link
            href="/"
            className={`hover:text-primary transition-colors ${
              pathname === "/" ? "text-primary font-semibold" : ""
            }`}
          >
            Protocol
          </Link>
          <Link
            href="/dashboard"
            className={`hover:text-primary transition-colors ${
              pathname === "/dashboard" ? "text-primary font-semibold" : ""
            }`}
          >
            Escrow Dashboard
          </Link>
          <Link
            href="/admin"
            className={`hover:text-primary transition-colors flex items-center gap-1.5 ${
              pathname === "/admin" ? "text-primary font-semibold" : ""
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5 text-status-disputed" />
            Dispute Desk
          </Link>
        </nav>

        {/* Right Action Area */}
        <div className="flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-3">
              <Link
                href="/dashboard"
                className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200/80 border border-border text-xs font-medium text-primary transition-colors"
              >
                <div className="w-2 h-2 rounded-full bg-status-verified" />
                <span className="font-mono">@{user.username}</span>
              </Link>
              
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-cobalt text-white hover:bg-cobalt-hover transition-colors shadow-sm"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Dashboard</span>
              </Link>

              <button
                onClick={handleLogout}
                title="Sign out"
                className="p-1.5 text-secondary hover:text-primary hover:bg-zinc-100 rounded-lg transition-colors"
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
                className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-lg bg-primary text-white hover:bg-zinc-800 transition-colors shadow-sm"
              >
                <span>Get Started</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
