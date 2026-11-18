"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, ShieldCheck, Menu } from "lucide-react";
import { BrandLogo } from "@/components/navigation/BrandLogo";
import { DesktopNavigation } from "@/components/navigation/DesktopNavigation";
import { LanguageSelector } from "@/components/navigation/LanguageSelector";
import { UserAccountMenu } from "@/components/navigation/UserAccountMenu";
import { SearchModal } from "@/components/navigation/SearchModal";
import { MobileNavigation } from "@/components/navigation/MobileNavigation";
import { getCurrentUser, type UserProfile } from "@/lib/auth";

export function Navbar() {
  const pathname = usePathname();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    setUser(getCurrentUser());
  }, [pathname]);

  // Handle scroll state for sticky header elevation
  useEffect(() => {
    function handleScroll() {
      if (window.scrollY > 20) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    }
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const isReviewer = user?.role === "reviewer" || user?.role === "admin" || user?.verifiedElder;

  return (
    <>
      {/* Screen Reader Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 z-50 rounded-xl bg-[#E2B93B] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#102B20] shadow-lg shadow-black/50 focus:outline-none focus:ring-2 focus:ring-white"
      >
        Skip to main content
      </a>

      {/* Production Sticky Header */}
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
          isScrolled
            ? "h-[72px] sm:h-[76px] bg-[#071A13]/96 backdrop-blur-2xl border-b border-[#A6C48A]/25 shadow-xl shadow-black/60"
            : "h-20 bg-[#0B2118]/90 backdrop-blur-xl border-b border-[#A6C48A]/15 shadow-md shadow-black/25"
        }`}
      >
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 gap-3 sm:gap-6">
          {/* =========================================================================
             A. BRAND SECTION
             ========================================================================= */}
          <div className="shrink-0 flex items-center">
            <BrandLogo />
          </div>

          {/* =========================================================================
             B. MAIN HORIZONTAL NAVIGATION (Desktop 1024px+)
             ========================================================================= */}
          <div className="hidden lg:flex items-center justify-center flex-1">
            <DesktopNavigation />
          </div>

          {/* =========================================================================
             C. UTILITY SECTION (Search, Language, Reviewer, User Menu, Mobile Toggle)
             ========================================================================= */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Quick Search Button */}
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              aria-label="Open search dialog (Press Cmd+K)"
              className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-2.5 py-1.5 rounded-xl border border-[#A6C48A]/25 bg-[#163B2C]/40 text-[#F5F3E9] hover:bg-[#1F5138]/60 hover:text-white hover:border-[#A6C48A]/45 transition select-none group"
            >
              <Search className="h-4 w-4 text-[#A6C48A] group-hover:text-[#E2B93B] transition-colors" />
              <span className="text-xs text-[#DCE9D7]/75 font-medium hidden md:inline">Search</span>
              <kbd className="hidden md:inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-mono text-[#A6C48A]/70 bg-black/30 border border-[#A6C48A]/20">
                ⌘K
              </kbd>
            </button>

            {/* Language Selector Dropdown (Desktop / Tablet) */}
            <div className="hidden sm:block">
              <LanguageSelector />
            </div>

            {/* Reviewer Moderation Link (for authorized reviewers/admins) */}
            {isReviewer && (
              <Link
                href="/reviewer"
                title="Reviewer Moderation Queue"
                className={`hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${
                  pathname === "/reviewer"
                    ? "border-emerald-500/50 bg-emerald-500/20 text-emerald-300"
                    : "border-[#A6C48A]/30 bg-[#163B2C]/40 text-[#A6C48A] hover:bg-[#1F5138]/50 hover:text-white"
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                <span>Reviewer</span>
              </Link>
            )}

            {/* User Account Menu / Sign In */}
            <UserAccountMenu />

            {/* Mobile Drawer Hamburger Button */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open full site menu"
              aria-expanded={isMobileMenuOpen}
              className="grid lg:hidden h-8 w-8 sm:h-9 sm:w-9 place-items-center rounded-xl bg-[#1F5138] border border-[#A6C48A]/40 text-[#F5F3E9] hover:bg-[#A6C48A] hover:text-[#102B20] transition active:scale-95 shadow-sm"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Global Search Modal */}
      <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />

      {/* Mobile Navigation Drawer */}
      <MobileNavigation isOpen={isMobileMenuOpen} onClose={() => setIsMobileMenuOpen(false)} />
    </>
  );
}
