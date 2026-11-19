"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ShieldCheck, AlertCircle } from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import { saveActiveUser, type UserProfile } from "@/lib/auth";

function GoogleAuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const errorParam = searchParams.get("error");
    const messageParam = searchParams.get("message");

    if (errorParam) {
      setError(messageParam || errorParam || "Google sign-in was not completed.");
      setLoading(false);
      return;
    }

    // Check if session was set via cookie
    const cookies = document.cookie.split(";").reduce((acc, c) => {
      const [k, v] = c.trim().split("=");
      acc[k] = v;
      return acc;
    }, {} as Record<string, string>);

    if (cookies["vr_user"]) {
      try {
        const user: UserProfile = JSON.parse(decodeURIComponent(cookies["vr_user"]));
        saveActiveUser(user);
        router.push("/dashboard?auth=google_success");
        return;
      } catch {
        // Fall through
      }
    }

    // If redirected here without session or error
    const code = searchParams.get("code");
    const state = searchParams.get("state");
    if (code && state) {
      window.location.href = `/api/auth/callback/google?code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`;
      return;
    }

    setError("No active Google authentication payload found.");
    setLoading(false);
  }, [searchParams, router]);

  return (
    <div className="w-full max-w-md p-6 sm:p-8 rounded-3xl bg-[#102B20]/90 border border-[#A6C48A]/30 backdrop-blur-xl text-center space-y-5 shadow-2xl">
      {loading ? (
        <div className="space-y-4">
          <div className="h-12 w-12 mx-auto rounded-full border-3 border-[#A6C48A] border-t-transparent animate-spin" />
          <h2 className="text-lg font-bold text-[#F5F3E9]">Verifying Google Authentication</h2>
          <p className="text-xs text-[#DCE9D7]/75">
            Securely validating session and OCAP identity credentials...
          </p>
        </div>
      ) : error ? (
        <div className="space-y-4">
          <div className="h-12 w-12 mx-auto rounded-2xl bg-rose-950/60 border border-rose-500/40 text-rose-400 flex items-center justify-center">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-[#F5F3E9]">Authentication Notice</h2>
          <p className="text-xs text-rose-200/90 leading-relaxed bg-rose-950/30 p-3 rounded-xl border border-rose-500/20">
            {error}
          </p>
          <div className="pt-2">
            <Link
              href="/login"
              className="inline-block px-5 py-2.5 rounded-full bg-[#1F5138] hover:bg-[#477A50] text-[#F5F3E9] text-xs font-semibold border border-[#A6C48A]/40 transition"
            >
              Return to Sign In
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="h-12 w-12 mx-auto rounded-2xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-400 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-[#F5F3E9]">Authentication Complete</h2>
          <p className="text-xs text-emerald-200/90">Redirecting to your dashboard...</p>
        </div>
      )}
    </div>
  );
}

export default function GoogleAuthCallbackPage() {
  return (
    <div className="min-h-screen pb-24 pt-20 flex flex-col items-center justify-center px-4">
      <Navbar />
      <Suspense
        fallback={
          <div className="w-full max-w-md p-8 rounded-3xl bg-[#102B20]/90 border border-[#A6C48A]/30 text-center space-y-3">
            <div className="h-10 w-10 mx-auto rounded-full border-2 border-[#A6C48A] border-t-transparent animate-spin" />
            <p className="text-xs text-[#A6C48A]">Loading authentication status...</p>
          </div>
        }
      >
        <GoogleAuthCallbackContent />
      </Suspense>
    </div>
  );
}
