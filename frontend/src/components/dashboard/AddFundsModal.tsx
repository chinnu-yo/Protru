"use client";

import React, { useState } from "react";
import { api } from "@/lib/api";
import { WalletOrder } from "@/types";
import {
  X,
  CreditCard,
  Zap,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
} from "lucide-react";

interface AddFundsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newBalance: number) => void;
  userEmail?: string;
  userName?: string;
}

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Razorpay: any;
  }
}

export function AddFundsModal({
  isOpen,
  onClose,
  onSuccess,
  userEmail = "user@protru.io",
  userName = "Protru User",
}: AddFundsModalProps) {
  const [amount, setAmount] = useState<number>(5000);
  const [loading, setLoading] = useState<boolean>(false);
  const [demoLoading, setDemoLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const quickPicks = [1000, 2500, 5000, 10000, 25000];

  // 1. Primary Path: Razorpay Checkout Integration
  const handleRazorpayPayment = async () => {
    if (amount <= 0) {
      setError("Please specify a valid amount in INR.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Step A: Create order on backend
      const orderData = await api<WalletOrder>("/wallet/create-order", {
        method: "POST",
        body: { amount_inr: amount },
      });

      // Step B: Ensure Razorpay script loaded
      if (typeof window.Razorpay === "undefined") {
        throw new Error(
          "Razorpay SDK is not loaded. Try using Quick Demo Top-Up or ensure internet access to checkout.razorpay.com."
        );
      }

      // Step C: Open Razorpay Test Mode modal
      const options = {
        key: orderData.key_id,
        amount: orderData.amount,
        currency: orderData.currency || "INR",
        name: "Protru Escrow Vault",
        description: `Wallet Escrow Top-Up (₹${amount})`,
        order_id: orderData.order_id,
        handler: async function (response: {
          razorpay_payment_id: string;
          razorpay_order_id: string;
          razorpay_signature: string;
        }) {
          try {
            // Step D: Verify payment signature with backend
            const verifyRes = await api<{ status: string; new_balance: number }>(
              "/wallet/verify-payment",
              {
                method: "POST",
                body: {
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                  amount_inr: amount,
                },
              }
            );

            onSuccess(verifyRes.new_balance);
            onClose();
          } catch (err: unknown) {
            setError(
              err instanceof Error
                ? err.message
                : "Payment verification failed on the server."
            );
          }
        },
        prefill: {
          name: userName,
          email: userEmail,
        },
        theme: {
          color: "#2563EB",
        },
        modal: {
          ondismiss: function () {
            setLoading(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", function (failResponse: { error: { description: string } }) {
        setError(failResponse.error?.description || "Payment failed in Razorpay sandbox.");
        setLoading(false);
      });

      rzp.open();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Unable to initiate Razorpay checkout.");
      }
    } finally {
      setLoading(false);
    }
  };

  // 2. Secondary Path: Quick Demo Top-Up (Direct credit without active keys)
  const handleDemoTopUp = async () => {
    if (amount <= 0) return;
    setDemoLoading(true);
    setError(null);

    try {
      const data = await api<{ status: string; new_balance: number }>(
        "/wallet/demo-topup",
        {
          method: "POST",
          body: { amount_inr: amount },
        }
      );
      onSuccess(data.new_balance);
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Demo top-up failed.");
      }
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-surface rounded-2xl border border-border max-w-md w-full p-6 shadow-xl relative overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-cobalt flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-primary tracking-display">
                Top Up Escrow Vault
              </h2>
              <span className="text-xs text-secondary">
                Direct UPI, NetBanking or Test Cards
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-secondary hover:text-primary hover:bg-zinc-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-status-disputed text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex-1">{error}</div>
          </div>
        )}

        {/* Amount Input */}
        <div className="mt-5 space-y-3">
          <label className="block text-xs font-semibold uppercase tracking-wider text-secondary">
            Deposit Amount (INR)
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-secondary font-mono font-bold text-lg">
              ₹
            </div>
            <input
              type="number"
              min="100"
              step="100"
              value={amount || ""}
              onChange={(e) => setAmount(Number(e.target.value))}
              placeholder="5000"
              className="w-full pl-9 pr-4 py-3 bg-surface border border-border rounded-xl text-xl font-mono font-bold text-primary font-tabular focus:outline-none focus:ring-2 focus:ring-cobalt/20 focus:border-cobalt transition-colors"
            />
          </div>

          {/* Quick presets */}
          <div className="flex flex-wrap gap-2 pt-1">
            {quickPicks.map((pick) => (
              <button
                key={pick}
                type="button"
                onClick={() => setAmount(pick)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-colors border ${
                  amount === pick
                    ? "bg-cobalt text-white border-cobalt"
                    : "bg-surface border-border text-secondary hover:bg-zinc-50 hover:text-primary"
                }`}
              >
                +₹{pick.toLocaleString("en-IN")}
              </button>
            ))}
          </div>
        </div>

        {/* Razorpay Trust Strip */}
        <div className="mt-6 p-3 rounded-lg bg-zinc-50 border border-border flex items-center justify-between text-xs text-secondary">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-status-verified" />
            <span>Razorpay 256-bit Encrypted Checkout</span>
          </div>
          <span className="font-mono text-[10px] bg-zinc-200 px-1.5 py-0.5 rounded text-zinc-700">
            TEST MODE
          </span>
        </div>

        {/* Primary Action Button: Razorpay Checkout */}
        <div className="mt-6 space-y-2.5">
          <button
            type="button"
            onClick={handleRazorpayPayment}
            disabled={loading || demoLoading || amount <= 0}
            className="w-full py-3.5 px-4 rounded-xl bg-cobalt hover:bg-cobalt-hover text-white font-medium text-sm transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Opening Razorpay Gateway...</span>
              </>
            ) : (
              <>
                <CreditCard className="w-4 h-4" />
                <span>Pay ₹{amount.toLocaleString("en-IN")} via Razorpay</span>
              </>
            )}
          </button>

          {/* Subtle Secondary Quick Demo Top-Up */}
          <button
            type="button"
            onClick={handleDemoTopUp}
            disabled={loading || demoLoading || amount <= 0}
            className="w-full py-2.5 px-4 rounded-xl border border-dashed border-zinc-300 hover:border-zinc-400 bg-surface text-secondary hover:text-primary text-xs font-medium transition-colors flex items-center justify-center gap-1.5"
          >
            {demoLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Zap className="w-3.5 h-3.5 text-amber-500" />
            )}
            <span>Instant Demo Top-Up (Bypass Payment Gateway)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
