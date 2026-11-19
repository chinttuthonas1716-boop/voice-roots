"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, TreePine, Sparkles } from "lucide-react";

interface AuthLayoutProps {
  children: React.ReactNode;
  subtitle?: string;
}

export function AuthLayout({ children }: AuthLayoutProps) {
  // Ensure sidebar body classes are stripped when auth layout mounts
  useEffect(() => {
    if (typeof document !== "undefined") {
      document.body.classList.remove("sidebar-expanded");
      document.body.classList.remove("sidebar-collapsed");
      document.body.classList.add("auth-page");
    }
    return () => {
      if (typeof document !== "undefined") {
        document.body.classList.remove("auth-page");
      }
    };
  }, []);

  return (
    <div className="min-h-screen w-full bg-[#071A13] text-[#F5F3E9] selection:bg-[#1F5138] selection:text-white flex flex-col justify-between relative overflow-x-hidden">
      {/* =========================================================================
          ATMOSPHERIC DEEP FOREST LIGHTING & MIST LAYERS
          ========================================================================= */}
      <div
        className="fixed inset-0 pointer-events-none -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#1F5138]/35 via-[#071A13]/90 to-[#040D09]"
        aria-hidden="true"
      />
      <div
        className="fixed top-0 left-1/2 -translate-x-1/2 w-[650px] h-[360px] bg-[#A6C48A]/10 rounded-full blur-[140px] pointer-events-none -z-10"
        aria-hidden="true"
      />
      <div
        className="fixed bottom-0 right-1/4 w-[420px] h-[280px] bg-[#163B2C]/30 rounded-full blur-[120px] pointer-events-none -z-10"
        aria-hidden="true"
      />

      {/* =========================================================================
          COMPACT AUTHENTICATION TOP HEADER (Logo + Back to Sanctuary)
          ========================================================================= */}
      <header className="w-full h-16 sm:h-20 flex items-center justify-between px-4 sm:px-8 lg:px-12 shrink-0 z-20 border-b border-[#A6C48A]/10 bg-[#071A13]/60 backdrop-blur-md">
        {/* Brand Logo & Title */}
        <Link
          href="/"
          className="flex items-center gap-2.5 sm:gap-3 group focus:outline-none focus:ring-2 focus:ring-[#A6C48A] rounded-xl px-1.5 py-1"
        >
          <div className="relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#1F5138] to-[#102B20] border border-[#A6C48A]/40 shadow-[0_0_15px_rgba(166,196,138,0.2)] group-hover:scale-105 transition-transform duration-200">
            <TreePine className="h-5 w-5 text-[#A6C48A] group-hover:text-[#E2B93B] transition-colors" />
            <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-[#E2B93B] shadow-[0_0_6px_#E2B93B]" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="font-serif-display text-base sm:text-lg font-bold tracking-tight text-[#F5F3E9] group-hover:text-white transition">
                VOICE ROOTS
              </span>
              <span className="h-1.5 w-1.5 rounded-full bg-[#E2B93B] animate-pulse" />
            </div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#A6C48A]/80 hidden sm:block">
              Oral Heritage & Data Sovereignty
            </span>
          </div>
        </Link>

        {/* Back Link to Home */}
        <Link
          href="/"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#A6C48A]/25 bg-[#163B2C]/40 text-xs font-semibold text-[#DCE9D7] hover:bg-[#1F5138]/60 hover:text-white hover:border-[#A6C48A]/40 transition group"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-[#A6C48A] group-hover:-translate-x-0.5 transition-transform" />
          <span>Return to Sanctuary</span>
        </Link>
      </header>

      {/* =========================================================================
          MAIN AUTHENTICATION CONTAINER (Horizontally & Vertically Centered)
          Responsive Card Width: 420–480px on desktop; full width with safe padding on mobile
          ========================================================================= */}
      <div className="flex-1 flex items-center justify-center py-6 sm:py-10 px-3 sm:px-6 w-full z-10">
        <main className="auth-main w-full max-w-[460px] sm:max-w-[480px] mx-auto">
          {children}
        </main>
      </div>

      {/* =========================================================================
          MINIMAL SOVEREIGNTY FOOTER
          ========================================================================= */}
      <footer className="w-full py-3 px-4 text-center shrink-0 z-20 border-t border-[#A6C48A]/10 bg-[#071A13]/80 text-[11px] text-[#A6C48A]/70 flex flex-wrap items-center justify-center gap-2">
        <span className="inline-flex items-center gap-1 font-semibold text-[#E2B93B]">
          <ShieldCheck className="h-3 w-3" />
          OCAP® Data Sovereignty
        </span>
        <span className="text-white/20">•</span>
        <span>Acoustic Masters are Immutable & Community Governed</span>
      </footer>
    </div>
  );
}
