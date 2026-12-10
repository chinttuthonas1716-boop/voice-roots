"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowRight,
  Loader2,
  CheckCircle2,
  AlertCircle,
  TreePine,
  Sparkles,
} from "lucide-react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { registerUserAsync, getGoogleAuthUrl, type UserRole, DEMO_USERS } from "@/lib/auth";

export default function SignUpPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [roleChoice, setRoleChoice] = useState<UserRole>("contributor");
  const [clanOrCommunity, setClanOrCommunity] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [googleSetupModal, setGoogleSetupModal] = useState<any | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessNotice(null);

    if (!fullName.trim() || fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please provide a valid email address.");
      return;
    }

    if (!password || password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match. Please re-enter.");
      return;
    }

    if (!consentAccepted) {
      setError("Please acknowledge the customary OCAP® data stewardship principles.");
      return;
    }

    setIsLoading(true);

    try {
      const newUser = await registerUserAsync({
        name: fullName.trim(),
        email: email.trim(),
        password,
        role: roleChoice,
        clanOrCommunity: clanOrCommunity.trim() || undefined,
      });

      if (roleChoice === "reviewer" || roleChoice === "admin") {
        setSuccessNotice(
          `Welcome, ${newUser.name}! Your account has been initialized. Your request for elevated ${roleChoice === "admin" ? "Administrator" : "Language Reviewer"} status is pending verification.`
        );
      } else {
        setSuccessNotice(`Account created successfully! Welcome to Voice Roots, ${newUser.name}.`);
      }

      setTimeout(() => {
        router.push("/dashboard");
      }, 1200);
    } catch (err: any) {
      setError(err?.message || "Registration failed. Please check your information and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await getGoogleAuthUrl();
      if (res.configured && res.url) {
        window.location.href = res.url;
      } else {
        setGoogleSetupModal(
          res.setupInstructions || {
            documentation: "/docs/GOOGLE_AUTH_SETUP.md",
            requiredVariables: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"],
          }
        );
      }
    } catch (err: any) {
      setError(err?.message || "Failed to initiate Google authentication.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout>
      {/* Feedback Alerts */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mb-4 rounded-2xl border border-rose-500/40 bg-rose-950/80 p-3.5 text-xs sm:text-sm text-rose-200 flex items-start gap-2.5 shadow-lg backdrop-blur-md"
          >
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-400 mt-0.5" />
            <div className="leading-relaxed">{error}</div>
          </motion.div>
        )}
        {successNotice && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mb-4 rounded-2xl border border-[#A6C48A]/40 bg-[#1F5138]/80 p-3.5 text-xs sm:text-sm text-[#DCE9D7] flex items-center gap-2.5 shadow-lg backdrop-blur-md"
          >
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#A6C48A]" />
            <div className="leading-relaxed">{successNotice}</div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =========================================================================
         REDESIGNED SPACIOUS REGISTRATION CARD (Warm Ivory + Forest Polish)
         Responsive Card Width: 420–480px on desktop; full width with safe margin on mobile
         ========================================================================= */}
      <div className="w-full bg-[#FBF9F1] text-[#102B20] rounded-3xl p-6 sm:p-8 md:p-9 shadow-[0_25px_65px_-12px_rgba(0,0,0,0.85)] border border-[#A6C48A]/50">
        {/* Card Header */}
        <div className="mb-6 sm:mb-7">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1F5138]/10 border border-[#1F5138]/15 text-[#1F5138] text-[11px] font-bold uppercase tracking-wider mb-3">
            <TreePine className="h-3.5 w-3.5 text-[#1F5138]" />
            <span>Heritage Collective</span>
          </div>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold tracking-tight text-[#102B20] leading-tight">
            Create your account
          </h1>
          <p className="text-xs sm:text-sm text-[#477A50] mt-1.5 leading-relaxed">
            Join the collective preserving unwritten mother tongues under OCAP® data sovereignty.
          </p>
        </div>

        {/* Registration Form */}
        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-4.5">
          {/* Full Name */}
          <div>
            <label className="block text-xs font-bold text-[#1F5138] uppercase tracking-wider mb-1.5">
              Full name
            </label>
            <div className="relative">
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Dr. Soyam Laxman"
                required
                className="w-full h-12 sm:h-[50px] rounded-xl bg-white border border-[#A6C48A]/60 px-4 pr-11 text-sm sm:text-base text-[#102B20] placeholder:text-[#102B20]/40 focus:outline-none focus:ring-2 focus:ring-[#1F5138] focus:border-[#1F5138] transition shadow-sm"
              />
              <User className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#477A50]/60 pointer-events-none" />
            </div>
          </div>

          {/* Email Address */}
          <div>
            <label className="block text-xs font-bold text-[#1F5138] uppercase tracking-wider mb-1.5">
              Email address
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

          {/* Password */}
          <div>
            <label className="block text-xs font-bold text-[#1F5138] uppercase tracking-wider mb-1.5">
              Password (min 8 characters)
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a strong password"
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

          {/* Confirm Password */}
          <div>
            <label className="block text-xs font-bold text-[#1F5138] uppercase tracking-wider mb-1.5">
              Confirm password
            </label>
            <input
              type={showPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm your password"
              required
              className="w-full h-12 sm:h-[50px] rounded-xl bg-white border border-[#A6C48A]/60 px-4 text-sm sm:text-base text-[#102B20] placeholder:text-[#102B20]/40 focus:outline-none focus:ring-2 focus:ring-[#1F5138] focus:border-[#1F5138] transition shadow-sm"
            />
          </div>

          {/* Role Choice */}
          <div>
            <label className="block text-xs font-bold text-[#1F5138] uppercase tracking-wider mb-1.5">
              Participation role
            </label>
            <select
              value={roleChoice}
              onChange={(e) => setRoleChoice(e.target.value as UserRole)}
              className="w-full h-12 sm:h-[50px] rounded-xl bg-white border border-[#A6C48A]/60 px-3.5 text-xs sm:text-sm text-[#102B20] focus:outline-none focus:ring-2 focus:ring-[#1F5138] transition shadow-sm cursor-pointer"
            >
              <option value="contributor">Community Contributor (Submit recordings & oral lore)</option>
              <option value="researcher">Researcher (Linguistic analysis & dialect study)</option>
              <option value="reviewer">Language Reviewer (Customary Elder / Linguist queue)</option>
            </select>
            {roleChoice === "reviewer" && (
              <p className="mt-1 text-[11px] text-[#477A50] leading-tight">
                Reviewer role starts with Contributor access until accredited by a verified community elder.
              </p>
            )}
          </div>

          {/* Community or Clan (Optional) */}
          <div>
            <label className="block text-xs font-bold text-[#1F5138] uppercase tracking-wider mb-1.5">
              Community, Clan or Institute (Optional)
            </label>
            <input
              type="text"
              value={clanOrCommunity}
              onChange={(e) => setClanOrCommunity(e.target.value)}
              placeholder="e.g. Toda Buffalo Sanctuary, Gondi Koitur Circle"
              className="w-full h-11 sm:h-12 rounded-xl bg-white border border-[#A6C48A]/60 px-4 text-xs sm:text-sm text-[#102B20] placeholder:text-[#102B20]/40 focus:outline-none focus:ring-2 focus:ring-[#1F5138] transition shadow-sm"
            />
          </div>

          {/* OCAP Consent Agreement */}
          <div className="pt-1">
            <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#102B20]/85 select-none">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                required
                className="mt-0.5 h-4 w-4 rounded border-[#A6C48A] text-[#1F5138] focus:ring-[#1F5138]"
              />
              <span className="leading-tight">
                I agree to uphold customary OCAP® sovereignty (original audio recordings remain community property and are never commodified).
              </span>
            </label>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-12 sm:h-[50px] rounded-xl bg-[#102B20] hover:bg-[#1F5138] text-[#F5F3E9] font-bold text-sm tracking-wide shadow-md transition flex items-center justify-center gap-2 mt-2 disabled:opacity-50 select-none cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-[#E2B93B]" />
                <span>Creating account...</span>
              </>
            ) : (
              <span>Create Account</span>
            )}
          </button>

          {/* Divider */}
          <div className="relative my-4 sm:my-5 flex items-center justify-center">
            <div className="w-full border-t border-[#A6C48A]/35" />
            <span className="absolute bg-[#FBF9F1] px-3 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#1F5138]/70">
              Or continue with
            </span>
          </div>

          {/* Google Sign-Up Button */}
          <button
            type="button"
            onClick={handleGoogleSignUp}
            disabled={isLoading}
            className="w-full h-12 sm:h-[50px] rounded-xl bg-white hover:bg-neutral-50 text-[#102B20] font-semibold text-sm border border-[#A6C48A]/70 shadow-sm flex items-center justify-center gap-3 transition select-none cursor-pointer disabled:opacity-50"
          >
            <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3.05h3.9c2.28-2.1 3.6-5.2 3.6-9.14z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.9-3.05c-1.08.72-2.45 1.16-4.03 1.16-3.1 0-5.74-2.1-6.68-4.93H1.26v3.13C3.26 21.36 7.33 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.32 14.27c-.24-.72-.38-1.49-.38-2.27s.14-1.55.38-2.27V6.6H1.26C.46 8.2.01 10.04.01 12s.45 3.8 1.25 5.4l4.06-3.13z"
              />
              <path
                fill="#EA4335"
                d="M12 4.77c1.77 0 3.35.61 4.6 1.8l3.43-3.43C17.95 1.2 15.24 0 12 0 7.33 0 3.26 2.64 1.26 6.6l4.06 3.13c.94-2.83 3.58-4.96 6.68-4.96z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>
        </form>

        {/* Footer */}
        <div className="mt-6 pt-5 border-t border-[#A6C48A]/35 text-center text-xs sm:text-sm text-[#102B20]/75">
          <span>Already have an account? </span>
          <Link
            href="/login"
            className="text-[#1F5138] hover:text-[#102B20] font-bold underline-offset-2 hover:underline transition"
          >
            Sign in
          </Link>
        </div>
      </div>

      {/* Google OAuth Modal */}
      {googleSetupModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg p-6 sm:p-7 rounded-3xl bg-[#0B2118] border border-[#A6C48A]/40 text-left shadow-2xl space-y-4 text-[#F5F3E9]">
            <div className="flex items-center gap-3 border-b border-[#A6C48A]/20 pb-3">
              <div className="h-10 w-10 rounded-xl bg-amber-950/60 border border-amber-500/40 text-amber-400 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#F5F3E9]">Google OAuth 2.0 Setup Required</h3>
                <p className="text-xs text-[#A6C48A]">Customary Sovereign Identity Verification (OCAP)</p>
              </div>
            </div>

            <p className="text-xs text-[#DCE9D7]/85 leading-relaxed">
              To ensure data sovereignty and prevent unauthorized access, Voice Roots requires authentic Google OAuth credentials.
            </p>

            <div className="p-3.5 rounded-xl bg-[#071A13] border border-[#A6C48A]/25 space-y-2 text-xs">
              <span className="font-bold text-[#A6C48A] block">Configuration Instructions:</span>
              <ol className="list-decimal list-inside space-y-1 text-[#DCE9D7]/80 text-[11px]">
                <li>Create an OAuth Web App in Google Cloud Console.</li>
                <li>Add your origin to Authorized JavaScript Origins.</li>
                <li>Set Authorized Redirect URI to:</li>
              </ol>
              <div className="p-2 rounded bg-black/60 font-mono text-[10px] text-[#A6C48A] break-all select-all border border-[#A6C48A]/20">
                {googleSetupModal.configuredRedirectUri ||
                  `${typeof window !== "undefined" ? window.location.origin : ""}/api/auth/callback/google`}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <a
                href="/docs/GOOGLE_AUTH_SETUP.md"
                target="_blank"
                rel="noreferrer"
                className="text-xs text-[#A6C48A] hover:underline font-semibold"
              >
                Read Setup Guide →
              </a>
              <button
                type="button"
                onClick={() => setGoogleSetupModal(null)}
                className="px-5 py-2 rounded-full bg-[#1F5138] hover:bg-[#477A50] text-[#F5F3E9] text-xs font-bold border border-[#A6C48A]/40 transition"
              >
                Close Notice
              </button>
            </div>
          </div>
        </div>
      )}
    </AuthLayout>
  );
}
