"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  MailCheck,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Send,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { AuthLayout } from "@/components/auth/AuthLayout";

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlToken = searchParams.get("token") || "";

  const [token, setToken] = useState(urlToken);
  const [email, setEmail] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isRequesting, setIsRequesting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isVerified, setIsVerified] = useState(false);

  useEffect(() => {
    if (urlToken) {
      handleAutoVerify(urlToken);
    }
  }, [urlToken]);

  const handleAutoVerify = async (tokenToVerify: string) => {
    setIsVerifying(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: tokenToVerify.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Email verification failed.");
      }
      setIsVerified(true);
      setSuccessMessage(data.message || "Your email address has been verified!");
    } catch (err: any) {
      setErrorMessage(err.message || "Verification token is invalid or has expired.");
    } finally {
      setIsVerifying(false);
    }
  };

  const handleManualVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!token.trim()) {
      setErrorMessage("Please enter a verification token.");
      return;
    }
    handleAutoVerify(token);
  };

  const handleRequestToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }
    setIsRequesting(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Could not generate verification link.");
      }
      setSuccessMessage("Verification token generated below:");
      if (data.token) {
        setToken(data.token);
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Request failed.");
    } finally {
      setIsRequesting(false);
    }
  };

  return (
    <div className="w-full">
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
         REDESIGNED EMAIL VERIFICATION CARD (Warm Ivory + Forest Polish)
         Responsive Card Width: 420–480px on desktop; full width with safe margin on mobile
         ========================================================================= */}
      <div className="w-full bg-[#FBF9F1] text-[#102B20] rounded-3xl p-6 sm:p-8 md:p-9 shadow-[0_25px_65px_-12px_rgba(0,0,0,0.85)] border border-[#A6C48A]/50">
        {/* Card Header */}
        <div className="mb-6 sm:mb-7">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1F5138]/10 border border-[#1F5138]/15 text-[#1F5138] text-[11px] font-bold uppercase tracking-wider mb-3">
            <MailCheck className="h-3.5 w-3.5 text-[#1F5138]" />
            <span>Account Integrity</span>
          </div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold tracking-tight text-[#102B20] leading-tight">
            Verify your email
          </h1>
          <p className="text-xs sm:text-sm text-[#477A50] mt-1.5 leading-relaxed">
            Confirm your identity to activate your oral preservation contributor passport.
          </p>
        </div>

        {isVerified ? (
          /* Verified State */
          <div className="text-center py-4 space-y-4">
            <div className="h-14 w-14 rounded-2xl bg-[#1F5138]/15 text-[#1F5138] flex items-center justify-center mx-auto border border-[#1F5138]/20">
              <CheckCircle2 className="h-8 w-8 text-[#1F5138]" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#102B20]">Email Verified!</h2>
              <p className="text-xs sm:text-sm text-[#477A50] mt-1 leading-relaxed">
                Your account is active. You can now contribute high-fidelity oral recordings and access the heritage archives.
              </p>
            </div>
            <Link
              href="/login"
              className="w-full h-12 rounded-xl bg-[#102B20] hover:bg-[#1F5138] text-[#F5F3E9] font-bold text-sm tracking-wide shadow-md transition flex items-center justify-center gap-2 mt-4"
            >
              <span>Continue to Sign In</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          /* Verification Form */
          <div className="space-y-6">
            <form onSubmit={handleManualVerify} className="space-y-4 sm:space-y-4.5">
              <div>
                <label className="block text-xs font-bold text-[#1F5138] uppercase tracking-wider mb-1.5">
                  Verification Token
                </label>
                <input
                  type="text"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste or enter verification token"
                  required
                  className="w-full h-12 sm:h-[50px] rounded-xl bg-white border border-[#A6C48A]/60 px-4 font-mono text-sm sm:text-base text-[#102B20] placeholder:text-[#102B20]/40 focus:outline-none focus:ring-2 focus:ring-[#1F5138] focus:border-[#1F5138] transition shadow-sm"
                />
              </div>

              <button
                type="submit"
                disabled={isVerifying}
                className="w-full h-12 sm:h-[50px] rounded-xl bg-[#102B20] hover:bg-[#1F5138] text-[#F5F3E9] font-bold text-sm tracking-wide shadow-md transition flex items-center justify-center gap-2 mt-2 disabled:opacity-50 select-none cursor-pointer"
              >
                {isVerifying ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-[#E2B93B]" />
                    <span>Verifying token...</span>
                  </>
                ) : (
                  <span>Verify Email</span>
                )}
              </button>
            </form>

            {/* Request New Token Section */}
            <div className="pt-5 border-t border-[#A6C48A]/35">
              <p className="text-xs font-bold uppercase tracking-wider text-[#1F5138] mb-2">
                Need a new token?
              </p>
              <form onSubmit={handleRequestToken} className="space-y-3">
                <div className="relative">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your account email"
                    required
                    className="w-full h-11 rounded-xl bg-white border border-[#A6C48A]/60 px-3.5 pr-10 text-xs sm:text-sm text-[#102B20] placeholder:text-[#102B20]/40 focus:outline-none focus:ring-2 focus:ring-[#1F5138] transition shadow-sm"
                  />
                  <Mail className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#477A50]/60 pointer-events-none" />
                </div>
                <button
                  type="submit"
                  disabled={isRequesting}
                  className="w-full h-10 border border-[#102B20]/30 hover:border-[#102B20] text-[#102B20] font-semibold rounded-xl text-xs transition flex items-center justify-center gap-1.5 hover:bg-black/5"
                >
                  {isRequesting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Generating token...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-3 w-3" />
                      <span>Generate Verification Token</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-6 pt-5 border-t border-[#A6C48A]/35 text-center text-xs sm:text-sm text-[#102B20]/75">
          <span>Finished verification? </span>
          <Link
            href="/login"
            className="text-[#1F5138] hover:text-[#102B20] font-bold underline-offset-2 hover:underline transition"
          >
            Return to Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <AuthLayout>
      <Suspense
        fallback={
          <div className="w-full bg-[#FBF9F1] p-8 rounded-3xl border border-[#A6C48A]/50 text-center space-y-3">
            <div className="h-10 w-10 mx-auto rounded-full border-2 border-[#1F5138] border-t-transparent animate-spin" />
            <p className="text-xs text-[#1F5138]">Loading verification session...</p>
          </div>
        }
      >
        <VerifyEmailContent />
      </Suspense>
    </AuthLayout>
  );
}
