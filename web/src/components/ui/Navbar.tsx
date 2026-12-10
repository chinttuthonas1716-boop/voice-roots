"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Search,
  ShieldCheck,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { BrandLogo } from "@/components/navigation/BrandLogo";
import { LanguageSelector } from "@/components/navigation/LanguageSelector";
import { UserAccountMenu } from "@/components/navigation/UserAccountMenu";
import { SearchModal } from "@/components/navigation/SearchModal";
import { AppSidebar } from "@/components/navigation/AppSidebar";
import { getCurrentUser, type UserProfile } from "@/lib/auth";

function getPageTitle(pathname: string): string {
  if (pathname === "/") return "Oral Heritage Platform";
  if (pathname === "/translate") return "Translation Studio";
  if (pathname === "/upload") return "Audio Upload Studio";
  if (pathname === "/record") return "48 kHz Voice Recorder";
  if (pathname === "/explore") return "Explore Languages & Dialects";
  if (pathname === "/dictionary") return "Indigenous Speech Dictionary";
  if (pathname === "/archive") return "Spoken Voice Transcriptions";
  if (pathname.startsWith("/heritage")) return "Digital Cultural Archives";
  if (pathname === "/reviewer") return "Community Elder Verification";
  if (pathname === "/search") return "Semantic Neural Search";
  if (pathname === "/links") return "Oral Knowledge Graph";
  if (pathname === "/flow") return "Governance & OCAP Protocols";
  if (pathname === "/research") return "Linguistic Research Tools";
  if (pathname === "/settings") return "Platform Settings";
  if (pathname === "/dashboard") return "Heritage Contributor Dashboard";
  if (pathname === "/login") return "Sign In to Voice Roots";
  if (pathname === "/signup") return "Join Heritage Circle";
  if (pathname.startsWith("/passport")) return "Heritage Audio Passport";
  return "Oral Heritage Platform";
}

export function Navbar() {
  const pathname = usePathname();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const isAuthRoute =
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/register" ||
    pathname === "/forgot-password" ||
    pathname === "/verify-email" ||
    pathname?.startsWith("/auth/");

  // On dedicated authentication routes, strip sidebar body classes
  useEffect(() => {
    if (typeof document !== "undefined") {
      if (isAuthRoute) {
        document.body.classList.remove("sidebar-expanded");
        document.body.classList.remove("sidebar-collapsed");
        document.body.classList.add("auth-page");
      } else {
        document.body.classList.remove("auth-page");
      }
    }
  }, [isAuthRoute]);

  useEffect(() => {
    setUser(getCurrentUser());
  }, [pathname]);

  // Sync sidebar state from localStorage and set body class for desktop offset
  useEffect(() => {
    if (typeof window !== "undefined" && !isAuthRoute) {
      const saved = localStorage.getItem("vr_sidebar_collapsed");
      const collapsed = saved === "true";
      setIsSidebarCollapsed(collapsed);
      if (collapsed) {
        document.body.classList.add("sidebar-collapsed");
        document.body.classList.remove("sidebar-expanded");
      } else {
        document.body.classList.add("sidebar-expanded");
        document.body.classList.remove("sidebar-collapsed");
      }
    }
  }, [isAuthRoute]);

  const handleToggleSidebarCollapse = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("vr_sidebar_collapsed", String(next));
      if (next) {
        document.body.classList.add("sidebar-collapsed");
        document.body.classList.remove("sidebar-expanded");
      } else {
        document.body.classList.add("sidebar-expanded");
        document.body.classList.remove("sidebar-collapsed");
      }
      return next;
    });
  };

  // Handle scroll state for sticky header elevation
  useEffect(() => {
    if (isAuthRoute) return;
    function handleScroll() {
      if (window.scrollY > 15) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    }
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isAuthRoute]);

  // Dedicated auth layout owns its own header & presentation (no sidebar)
  if (isAuthRoute) {
    return null;
  }

  const isReviewer = user?.role === "reviewer" || user?.role === "admin" || user?.verifiedElder;
  const currentTitle = getPageTitle(pathname);

  return (
    <>
      {/* Screen Reader Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 z-50 rounded-xl bg-[#E2B93B] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#102B20] shadow-lg shadow-black/50 focus:outline-none focus:ring-2 focus:ring-white"
      >
        Skip to main content
      </a>

      {/* Production Compact Sticky Header (h-16 / 64px) */}
      <header
        className={`fixed inset-x-0 top-0 z-40 h-16 transition-all duration-200 select-none ${
          isScrolled
            ? "bg-[#071A13]/98 backdrop-blur-2xl border-b border-[#A6C48A]/25 shadow-xl shadow-black/50"
            : "bg-[#0B2118]/92 backdrop-blur-xl border-b border-[#A6C48A]/15 shadow-sm shadow-black/20"
        }`}
      >
        <div className="flex h-full w-full items-center justify-between px-3 sm:px-6 gap-2 sm:gap-4">
          {/* =========================================================================
             A. BRAND & PAGE IDENTITY SECTION
             ========================================================================= */}
          <div className="flex items-center gap-2 sm:gap-3.5 shrink-0 min-w-0">
            {/* Desktop Sidebar Collapse Toggle Button */}
            <button
              type="button"
              onClick={handleToggleSidebarCollapse}
              title={isSidebarCollapsed ? "Expand sidebar navigation" : "Collapse sidebar navigation"}
              className="hidden lg:flex h-9 w-9 items-center justify-center rounded-xl bg-[#163B2C]/50 border border-[#A6C48A]/25 text-[#A6C48A] hover:bg-[#1F5138] hover:text-[#F5F3E9] transition"
            >
              {isSidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>

            {/* Mobile Hamburger Drawer Toggle */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open mobile menu"
              className="flex lg:hidden h-9 w-9 items-center justify-center rounded-xl bg-[#163B2C]/50 border border-[#A6C48A]/25 text-[#A6C48A] hover:bg-[#1F5138] hover:text-[#F5F3E9] transition"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Brand Logo */}
            <BrandLogo />

            {/* Current Page Title Badge (Clean Context Indicator) */}
            <div className="hidden md:flex items-center gap-2 pl-2 sm:pl-3 border-l border-[#A6C48A]/20">
              <span className="h-1.5 w-1.5 rounded-full bg-[#E2B93B] shadow-[0_0_6px_#E2B93B]" />
              <span className="text-xs font-semibold text-[#DCE9D7]/80 truncate max-w-[220px] lg:max-w-[320px]">
                {currentTitle}
              </span>
            </div>
          </div>

          {/* =========================================================================
             B. UTILITY SECTION (Search, Language, Reviewer, User Menu)
             ========================================================================= */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Quick Search Button */}
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              aria-label="Open search dialog (Press Cmd+K)"
              className="flex items-center gap-1.5 sm:gap-2 px-2.5 py-1.5 rounded-xl border border-[#A6C48A]/25 bg-[#163B2C]/40 text-[#F5F3E9] hover:bg-[#1F5138]/60 hover:text-white hover:border-[#A6C48A]/45 transition select-none group"
            >
              <Search className="h-4 w-4 text-[#A6C48A] group-hover:text-[#E2B93B] transition-colors" />
              <span className="text-xs text-[#DCE9D7]/75 font-medium hidden md:inline">Search</span>
              <kbd className="hidden md:inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-mono text-[#A6C48A]/70 bg-black/30 border border-[#A6C48A]/20">
                ⌘K
              </kbd>
            </button>

            {/* Language Selector Dropdown */}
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
          </div>
        </div>
      </header>

      {/* Primary Left-Side Vertical Sidebar (Desktop + Mobile Drawer) */}
      <AppSidebar
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={handleToggleSidebarCollapse}
        isMobileOpen={isMobileMenuOpen}
        onMobileClose={() => setIsMobileMenuOpen(false)}
      />

      {/* Global Search Modal */}
      <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </>
  );
}
