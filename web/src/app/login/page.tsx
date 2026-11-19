"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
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
import {
  getCurrentUser,
  loginUserAsync,
  getGoogleAuthUrl,
  logoutUser,
  type UserProfile,
  type UserRole,
  DEMO_USERS,
} from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [googleSetupModal, setGoogleSetupModal] = useState<any | null>(null);

  useEffect(() => {
    const user = getCurrentUser();
    if (user) {
      setCurrentUser(user);
    }

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlError = params.get("error");
      const urlMsg = params.get("message");
      if (urlError || urlMsg) {
        setError(urlMsg || urlError || "Authentication error occurred.");
      }
    }
  }, []);

  const getRedirectPathForRole = (role: UserRole) => {
    switch (role) {
      case "admin":
        return "/admin";
      case "reviewer":
        return "/reviewer";
      case "researcher":
        return "/explore";
      default:
        return "/dashboard";
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    if (!password.trim()) {
      setError("Please enter your password.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setMessage(null);

    try {
      const user = await loginUserAsync(email.trim(), password, rememberMe);
      setCurrentUser(user);
      setMessage(`Welcome back, ${user.name}!`);
      const target = getRedirectPathForRole(user.role);
      setTimeout(() => router.push(target), 600);
    } catch (err: any) {
      setError(err?.message || "Invalid credentials. Please verify your email and password.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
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

  const handleQuickDemoSelect = async (demoEmail: string, demoRole: UserRole) => {
    setEmail(demoEmail);
    const passwords: Record<string, string> = {
      "admin@voiceroots.org": "Admin@123",
      "soyam.laxman@voiceroots.org": "Elder@123",
      "ananya.sen@indiclinguistics.edu": "Linguist@123",
      "priya.sharma@gmail.com": "Priya@123",
    };
    const pwd = passwords[demoEmail] || "VoiceRoots@2026";
    setPassword(pwd);
    setIsLoading(true);
    setError(null);
    try {
      const user = await loginUserAsync(demoEmail, pwd, true);
      setCurrentUser(user);
      setMessage(`Signed in as ${user.name} (${user.roleTitle}).`);
      const target = getRedirectPathForRole(user.role);
      setTimeout(() => router.push(target), 600);
    } catch (err: any) {
      setError(err?.message || "Quick sign-in failed.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = () => {
    logoutUser();
    setCurrentUser(null);
    setEmail("");
    setPassword("");
    setMessage("Signed out successfully.");
  };

  return (
    <AuthLayout>
      {/* Feedback Messages */}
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
        {message && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mb-4 rounded-2xl border border-[#A6C48A]/40 bg-[#1F5138]/80 p-3.5 text-xs sm:text-sm text-[#DCE9D7] flex items-center gap-2.5 shadow-lg backdrop-blur-md"
          >
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#A6C48A]" />
            <div className="leading-relaxed">{message}</div>
          </motion.div>
        )}
      </AnimatePresence>

      {currentUser ? (
        /* =========================================================================
           ACTIVE VERIFIED SESSION VIEW
           ========================================================================= */
        <div className="w-full bg-[#FBF9F1] text-[#102B20] rounded-3xl p-6 sm:p-9 shadow-[0_25px_65px_-12px_rgba(0,0,0,0.85)] border border-[#A6C48A]/45 text-center space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1F5138]/10 text-[#1F5138] text-[11px] font-bold uppercase tracking-wider">
            <ShieldCheck className="h-3.5 w-3.5 text-[#1F5138]" />
            Active Sovereign Session
          </div>
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#102B20] tracking-tight">{currentUser.name}</h2>
            <p className="text-xs sm:text-sm text-[#477A50] mt-1">{currentUser.email}</p>
          </div>
          <div className="inline-block bg-[#1F5138] text-[#F5F3E9] text-xs font-semibold px-3.5 py-1.5 rounded-full shadow-sm">
            {currentUser.roleTitle}
          </div>

          <div className="space-y-3 pt-3">
            <button
              type="button"
              onClick={() => router.push(getRedirectPathForRole(currentUser.role))}
              className="w-full h-12 bg-[#102B20] hover:bg-[#1F5138] text-[#F5F3E9] font-bold rounded-xl transition flex items-center justify-center gap-2 shadow-md"
            >
              <span>Continue to Dashboard</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full h-11 border border-[#102B20]/25 text-[#102B20] hover:bg-black/5 font-semibold rounded-xl text-xs sm:text-sm transition"
            >
              Sign out of this session
            </button>
          </div>
        </div>
      ) : (
        /* =========================================================================
           REDESIGNED SPACIOUS LOGIN CARD (Warm Ivory + Forest Polish)
           Responsive Card Width: 420–480px on desktop; full width with safe margin on mobile
           ========================================================================= */
        <div className="w-full bg-[#FBF9F1] text-[#102B20] rounded-3xl p-6 sm:p-8 md:p-9 shadow-[0_25px_65px_-12px_rgba(0,0,0,0.85)] border border-[#A6C48A]/50">
          {/* Card Header */}
          <div className="mb-6 sm:mb-7">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1F5138]/10 border border-[#1F5138]/15 text-[#1F5138] text-[11px] font-bold uppercase tracking-wider mb-3">
              <TreePine className="h-3.5 w-3.5 text-[#1F5138]" />
              <span>Voice Roots Archive</span>
            </div>
            <h1 className="font-serif-display text-2xl sm:text-3xl font-bold tracking-tight text-[#102B20] leading-tight">
              Sign in to your account
            </h1>
            <p className="text-xs sm:text-sm text-[#477A50] mt-1.5 leading-relaxed">
              Continue preserving and studying unwritten oral traditions.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSignIn} className="space-y-4 sm:space-y-4.5">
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
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-[#1F5138] uppercase tracking-wider">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs text-[#1F5138] hover:text-[#102B20] font-semibold underline-offset-2 hover:underline transition"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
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

            {/* Remember Me Checkbox */}
            <div className="flex items-center gap-2 pt-0.5">
              <input
                id="rememberMe"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-[#A6C48A] text-[#1F5138] focus:ring-[#1F5138] cursor-pointer"
              />
              <label htmlFor="rememberMe" className="text-xs sm:text-sm text-[#102B20]/80 cursor-pointer select-none">
                Remember me on this device
              </label>
            </div>

            {/* Full-Width Sign In Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 sm:h-[50px] rounded-xl bg-[#102B20] hover:bg-[#1F5138] text-[#F5F3E9] font-bold text-sm tracking-wide shadow-md transition flex items-center justify-center gap-2 mt-2 disabled:opacity-50 select-none cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-[#E2B93B]" />
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Sign In</span>
              )}
            </button>

            {/* Divider */}
            <div className="relative my-4 sm:my-5 flex items-center justify-center">
              <div className="w-full border-t border-[#A6C48A]/35" />
              <span className="absolute bg-[#FBF9F1] px-3 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#1F5138]/70">
                Or continue with
              </span>
            </div>

            {/* Google Authentication Button */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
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

          {/* Footer Navigation */}
          <div className="mt-6 pt-5 border-t border-[#A6C48A]/35 text-center text-xs sm:text-sm text-[#102B20]/75">
            <span>New to Voice Roots? </span>
            <Link
              href="/signup"
              className="text-[#1F5138] hover:text-[#102B20] font-bold underline-offset-2 hover:underline transition"
            >
              Create an account
            </Link>
          </div>
        </div>
      )}

      {/* Quick Evaluation & Role Switcher (Non-Intrusive Quick Login for QA) */}
      <div className="mt-6 p-4 rounded-2xl bg-[#0B2118]/80 border border-[#A6C48A]/25 backdrop-blur-md text-center">
        <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#A6C48A] mb-2.5">
          QA & Evaluation Quick Switcher
        </p>
        <div className="grid grid-cols-2 gap-2 text-xs">
          {DEMO_USERS.slice(0, 4).map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => handleQuickDemoSelect(u.email, u.role)}
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-left hover:border-[#A6C48A]/50 hover:bg-[#1F5138]/40 transition group"
            >
              <p className="font-semibold text-xs text-[#F5F3E9] truncate group-hover:text-white">{u.name}</p>
              <p className="text-[10px] text-[#A6C48A] uppercase tracking-wider truncate">
                {u.roleTitle.split(" ")[0]} ({u.role})
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Google OAuth Configuration Modal (Honest UX when credentials are unset) */}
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
              To ensure data sovereignty and prevent unauthorized access, Voice Roots requires authentic Google OAuth credentials. Simulated or synthetic logins are strictly disabled.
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
              <p className="text-[10px] text-[#DCE9D7]/60">
                Set <code className="text-[#A6C48A]">GOOGLE_CLIENT_ID</code> and{" "}
                <code className="text-[#A6C48A]">GOOGLE_CLIENT_SECRET</code> in your environment variables.
              </p>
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
