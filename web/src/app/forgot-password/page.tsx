"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  KeyRound,
  ShieldCheck,
  Loader2,
  TreePine,
} from "lucide-react";
import { AuthLayout } from "@/components/auth/AuthLayout";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Step 1: Request Token
  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMessage("Please enter a valid account email address.");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Password reset request failed.");
      }

      setSuccessMessage(data.message || "Reset token issued.");
      if (data.resetToken) {
        setToken(data.resetToken);
      }
      setStep(2);
    } catch (err: any) {
      setErrorMessage(err.message || "An error occurred while requesting password reset.");
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2: Set New Password
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!token.trim()) {
      setErrorMessage("Please provide your reset token.");
      return;
    }
    if (!newPassword || newPassword.length < 8) {
      setErrorMessage("New password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: token.trim(), newPassword }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Password update failed.");
      }

      setSuccessMessage("Password successfully updated! Redirecting to sign in...");
      setTimeout(() => {
        router.push("/login");
      }, 1400);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to update password.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout>
      {/* Feedback Alerts */}
      <AnimatePresence>
        {errorMessage && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mb-4 rounded-2xl border border-rose-500/40 bg-rose-950/80 p-3.5 text-xs sm:text-sm text-rose-200 flex items-start gap-2.5 shadow-lg backdrop-blur-md"
          >
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-400 mt-0.5" />
            <div className="leading-relaxed">{errorMessage}</div>
          </motion.div>
        )}
        {successMessage && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mb-4 rounded-2xl border border-[#A6C48A]/40 bg-[#1F5138]/80 p-3.5 text-xs sm:text-sm text-[#DCE9D7] flex items-center gap-2.5 shadow-lg backdrop-blur-md"
          >
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#A6C48A]" />
            <div className="leading-relaxed">{successMessage}</div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =========================================================================
         REDESIGNED PASSWORD RECOVERY CARD (Warm Ivory + Forest Polish)
         Responsive Card Width: 420–480px on desktop; full width with safe margin on mobile
         ========================================================================= */}
      <div className="w-full bg-[#FBF9F1] text-[#102B20] rounded-3xl p-6 sm:p-8 md:p-9 shadow-[0_25px_65px_-12px_rgba(0,0,0,0.85)] border border-[#A6C48A]/50">
        {/* Card Header */}
        <div className="mb-6 sm:mb-7">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1F5138]/10 border border-[#1F5138]/15 text-[#1F5138] text-[11px] font-bold uppercase tracking-wider mb-3">
            <KeyRound className="h-3.5 w-3.5 text-[#1F5138]" />
            <span>Account Security</span>
          </div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold tracking-tight text-[#102B20] leading-tight">
            {step === 1 ? "Reset your password" : "Set new password"}
          </h1>
          <p className="text-xs sm:text-sm text-[#477A50] mt-1.5 leading-relaxed">
            {step === 1
              ? "Enter your registered email address to receive a verification reset token."
              : "Enter your verification token and choose a new secure password."}
          </p>
        </div>

        {step === 1 ? (
          /* Step 1: Request Token */
          <form onSubmit={handleRequestReset} className="space-y-4 sm:space-y-4.5">
            <div>
              <label className="block text-xs font-bold text-[#1F5138] uppercase tracking-wider mb-1.5">
                Account Email address
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  required
                  className="w-full h-12 sm:h-[50px] rounded-xl bg-white border border-[#A6C48A]/60 px-4 pr-11 text-sm sm:text-base text-[#102B20] placeholder:text-[#102B20]/40 focus:outline-none focus:ring-2 focus:ring-[#1F5138] focus:border-[#1F5138] transition shadow-sm"
                />
                <Mail className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#477A50]/60 pointer-events-none" />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 sm:h-[50px] rounded-xl bg-[#102B20] hover:bg-[#1F5138] text-[#F5F3E9] font-bold text-sm tracking-wide shadow-md transition flex items-center justify-center gap-2 mt-2 disabled:opacity-50 select-none cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-[#E2B93B]" />
                  <span>Issuing token...</span>
                </>
              ) : (
                <span>Request Reset Token</span>
              )}
            </button>
          </form>
        ) : (
          /* Step 2: Set New Password */
          <form onSubmit={handleResetPassword} className="space-y-4 sm:space-y-4.5">
            <div>
              <label className="block text-xs font-bold text-[#1F5138] uppercase tracking-wider mb-1.5">
                Verification Token
              </label>
              <input
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste your reset token"
                required
                className="w-full h-12 sm:h-[50px] rounded-xl bg-white border border-[#A6C48A]/60 px-4 font-mono text-sm sm:text-base text-[#102B20] placeholder:text-[#102B20]/40 focus:outline-none focus:ring-2 focus:ring-[#1F5138] focus:border-[#1F5138] transition shadow-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1F5138] uppercase tracking-wider mb-1.5">
                New Password (min 8 characters)
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter your new password"
                  required
                  className="w-full h-12 sm:h-[50px] rounded-xl bg-white border border-[#A6C48A]/60 px-4 pr-12 text-sm sm:text-base text-[#102B20] placeholder:text-[#102B20]/40 focus:outline-none focus:ring-2 focus:ring-[#1F5138] focus:border-[#1F5138] transition shadow-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#477A50]/70 hover:text-[#102B20] transition p-1"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1F5138] uppercase tracking-wider mb-1.5">
                Confirm New Password
              </label>
              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm your new password"
                required
                className="w-full h-12 sm:h-[50px] rounded-xl bg-white border border-[#A6C48A]/60 px-4 text-sm sm:text-base text-[#102B20] placeholder:text-[#102B20]/40 focus:outline-none focus:ring-2 focus:ring-[#1F5138] focus:border-[#1F5138] transition shadow-sm"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 sm:h-[50px] rounded-xl bg-[#102B20] hover:bg-[#1F5138] text-[#F5F3E9] font-bold text-sm tracking-wide shadow-md transition flex items-center justify-center gap-2 mt-2 disabled:opacity-50 select-none cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-[#E2B93B]" />
                  <span>Updating password...</span>
                </>
              ) : (
                <span>Update Password</span>
              )}
            </button>
          </form>
        )}

        {/* Footer */}
        <div className="mt-6 pt-5 border-t border-[#A6C48A]/35 text-center text-xs sm:text-sm text-[#102B20]/75">
          <span>Remember your credentials? </span>
          <Link
            href="/login"
            className="text-[#1F5138] hover:text-[#102B20] font-bold underline-offset-2 hover:underline transition"
          >
            Return to Sign in
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
