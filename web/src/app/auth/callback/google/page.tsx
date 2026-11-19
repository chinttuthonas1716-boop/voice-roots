"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ShieldCheck, AlertCircle, Loader2 } from "lucide-react";
import { AuthLayout } from "@/components/auth/AuthLayout";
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
    <div className="w-full bg-[#FBF9F1] text-[#102B20] rounded-3xl p-7 sm:p-9 shadow-[0_25px_65px_-12px_rgba(0,0,0,0.85)] border border-[#A6C48A]/50 text-center space-y-5">
      {loading ? (
        <div className="space-y-4 py-4">
          <div className="h-12 w-12 mx-auto rounded-full border-3 border-[#1F5138] border-t-transparent animate-spin" />
          <h2 className="text-xl font-bold text-[#102B20]">Verifying Google Authentication</h2>
          <p className="text-xs sm:text-sm text-[#477A50] leading-relaxed">
            Securely validating session and OCAP identity credentials...
          </p>
        </div>
      ) : error ? (
        <div className="space-y-4 py-2">
          <div className="h-12 w-12 mx-auto rounded-2xl bg-rose-950/20 border border-rose-500/40 text-rose-600 flex items-center justify-center">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-[#102B20]">Authentication Notice</h2>
          <p className="text-xs sm:text-sm text-rose-900 leading-relaxed bg-rose-50 p-3.5 rounded-xl border border-rose-200">
            {error}
          </p>
          <div className="pt-2">
            <Link
              href="/login"
              className="inline-block px-6 py-3 rounded-xl bg-[#102B20] hover:bg-[#1F5138] text-[#F5F3E9] text-xs sm:text-sm font-bold shadow-md transition"
            >
              Return to Sign In
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3 py-4">
          <div className="h-12 w-12 mx-auto rounded-2xl bg-[#1F5138]/15 border border-[#1F5138]/20 text-[#1F5138] flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-[#102B20]">Authentication Complete</h2>
          <p className="text-xs sm:text-sm text-[#477A50]">Redirecting to your dashboard...</p>
        </div>
      )}
    </div>
  );
}

export default function GoogleAuthCallbackPage() {
  return (
    <AuthLayout>
      <Suspense
        fallback={
          <div className="w-full bg-[#FBF9F1] p-8 rounded-3xl border border-[#A6C48A]/50 text-center space-y-3">
            <div className="h-10 w-10 mx-auto rounded-full border-2 border-[#1F5138] border-t-transparent animate-spin" />
            <p className="text-xs text-[#1F5138]">Loading authentication status...</p>
          </div>
        }
      >
        <GoogleAuthCallbackContent />
      </Suspense>
    </AuthLayout>
  );
}
