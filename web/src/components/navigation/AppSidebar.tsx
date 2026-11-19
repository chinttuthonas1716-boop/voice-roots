"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Compass,
  BookA,
  Mic,
  UploadCloud,
  Languages,
  FileAudio,
  Archive,
  ShieldCheck,
  Search,
  Network,
  Scale,
  BarChart3,
  Settings,
  Code,
  ChevronLeft,
  ChevronRight,
  X,
  ExternalLink,
  Sparkles,
  Info,
  Layers,
} from "lucide-react";

export interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  badgeColor?: string;
  external?: boolean;
}

export interface NavCategory {
  title: string;
  items: NavItem[];
}

export const SIDEBAR_CATEGORIES: NavCategory[] = [
  {
    title: "Exploration",
    items: [
      { name: "Home", href: "/", icon: Home },
      { name: "Explore Languages", href: "/explore", icon: Compass, badge: "13+" },
      { name: "Dictionary", href: "/dictionary", icon: BookA },
    ],
  },
  {
    title: "Voice Studio",
    items: [
      { name: "Record Voice", href: "/record", icon: Mic, badge: "Live" },
      { name: "Upload Audio", href: "/upload", icon: UploadCloud },
      { name: "Translate", href: "/translate", icon: Languages, badge: "AI" },
      { name: "My Recordings", href: "/dashboard", icon: Layers },
    ],
  },
  {
    title: "Heritage Archives",
    items: [
      { name: "Transcriptions", href: "/archive", icon: FileAudio },
      { name: "Digital Archives", href: "/heritage/public", icon: Archive },
      { name: "Community Verification", href: "/reviewer", icon: ShieldCheck, badge: "Elder" },
    ],
  },
  {
    title: "Intelligence & Research",
    items: [
      { name: "Semantic Search", href: "/search", icon: Search },
      { name: "Knowledge Graph", href: "/links", icon: Network },
      { name: "Governance", href: "/flow", icon: Scale },
      { name: "Research Tools", href: "/research", icon: BarChart3 },
    ],
  },
  {
    title: "System",
    items: [
      { name: "About", href: "/about", icon: Info },
      { name: "Settings", href: "/settings", icon: Settings },
      { name: "API Documentation", href: "http://localhost:8000/docs", icon: Code, external: true },
    ],
  },
];

interface AppSidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onMobileClose: () => void;
}

export function AppSidebar({
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onMobileClose,
}: AppSidebarProps) {
  const pathname = usePathname();

  // Close mobile drawer on route change
  useEffect(() => {
    onMobileClose();
  }, [pathname]);

  // Handle escape key on mobile
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && isMobileOpen) {
        onMobileClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileOpen, onMobileClose]);

  const renderNavLinks = (isDrawer = false) => (
    <div className="space-y-6 py-3">
      {SIDEBAR_CATEGORIES.map((cat, idx) => (
        <div key={idx} className="space-y-1">
          {(!isCollapsed || isDrawer) && (
            <h4 className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#A6C48A]/60 select-none">
              {cat.title}
            </h4>
          )}
          <nav className="space-y-0.5">
            {cat.items.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href) && !item.external;

              const content = (
                <div
                  className={`group relative flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all select-none ${
                    isActive
                      ? "bg-[#1F5138] text-[#F5F3E9] shadow-md shadow-black/30 border-l-4 border-[#E2B93B]"
                      : "text-[#DCE9D7]/75 hover:bg-[#163B2C]/50 hover:text-white"
                  } ${isCollapsed && !isDrawer ? "justify-center px-2" : ""}`}
                  title={isCollapsed && !isDrawer ? item.name : undefined}
                >
                  <Icon
                    className={`shrink-0 transition-transform ${
                      isCollapsed && !isDrawer ? "h-5 w-5" : "h-4 w-4"
                    } ${
                      isActive
                        ? "text-[#E2B93B]"
                        : "text-[#A6C48A] group-hover:text-[#F5F3E9] group-hover:scale-105"
                    }`}
                  />

                  {(!isCollapsed || isDrawer) && (
                    <div className="flex-1 flex items-center justify-between min-w-0">
                      <span className="truncate">{item.name}</span>
                      {item.badge && (
                        <span
                          className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-bold uppercase ${
                            item.badge === "Elder"
                              ? "bg-emerald-900/60 text-emerald-300 border border-emerald-500/30"
                              : item.badge === "AI"
                              ? "bg-[#E2B93B]/20 text-[#E2B93B] border border-[#E2B93B]/30"
                              : item.badge === "Live"
                              ? "bg-rose-950/60 text-rose-300 border border-rose-500/30 animate-pulse"
                              : "bg-[#102B20] text-[#A6C48A] border border-[#A6C48A]/25"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                      {item.external && (
                        <ExternalLink className="h-3 w-3 text-[#A6C48A]/50 group-hover:text-[#A6C48A]" />
                      )}
                    </div>
                  )}

                  {/* Tooltip on collapsed desktop view */}
                  {isCollapsed && !isDrawer && (
                    <div className="pointer-events-none absolute left-full ml-2 hidden rounded-md bg-[#071A13] px-2 py-1 text-[11px] font-medium text-[#F5F3E9] shadow-lg border border-[#A6C48A]/30 group-hover:block whitespace-nowrap z-50">
                      {item.name}
                      {item.badge && ` (${item.badge})`}
                    </div>
                  )}
                </div>
              );

              return item.external ? (
                <a
                  key={item.name}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                >
                  {content}
                </a>
              ) : (
                <Link key={item.name} href={item.href} className="block">
                  {content}
                </Link>
              );
            })}
          </nav>
        </div>
      ))}
    </div>
  );

  return (
    <>
      {/* =========================================================================
         DESKTOP VERTICAL SIDEBAR (lg: 1024px+)
         Fixed position starting right under the 64px compact header.
         ========================================================================= */}
      <aside
        aria-label="Primary sidebar navigation"
        className={`hidden lg:flex fixed left-0 top-16 bottom-0 z-30 flex-col bg-[#071A13]/95 backdrop-blur-2xl border-r border-[#A6C48A]/20 transition-all duration-300 ease-in-out select-none ${
          isCollapsed ? "w-[72px]" : "w-64"
        }`}
      >
        {/* Scrollable Navigation Area */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-2.5 scrollbar-thin scrollbar-thumb-[#163B2C] scrollbar-track-transparent">
          {renderNavLinks(false)}
        </div>

        {/* Footer with Collapse/Expand Action & OCAP Badge */}
        <div className="p-2.5 border-t border-[#A6C48A]/15 bg-[#0B2118]/60 shrink-0">
          {!isCollapsed && (
            <div className="mb-2 p-2 rounded-xl bg-[#071A13]/80 border border-[#A6C48A]/20 flex items-center justify-between text-[11px]">
              <span className="font-semibold text-[#A6C48A] flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-[#E2B93B]" />
                <span>OCAP® Sovereign</span>
              </span>
              <span className="text-[10px] font-mono text-[#DCE9D7]/60">v2.4.0</span>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold text-[#A6C48A] hover:bg-[#163B2C]/60 hover:text-white transition border border-[#A6C48A]/20"
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <>
                <ChevronLeft className="h-4 w-4" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* =========================================================================
         MOBILE RESPONSIVE DRAWER (<1024px)
         Slide-out drawer with misty dark backdrop and accessible focus.
         ========================================================================= */}
      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
            onClick={onMobileClose}
            aria-hidden="true"
          />

          {/* Drawer Panel */}
          <div className="relative w-72 sm:w-80 max-w-[85vw] h-full bg-[#071A13] border-r border-[#A6C48A]/30 flex flex-col shadow-2xl z-10 animate-in slide-in-from-left duration-250">
            {/* Drawer Header */}
            <div className="h-16 flex items-center justify-between px-4 border-b border-[#A6C48A]/20 shrink-0 bg-[#0B2118]">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-[#1F5138] flex items-center justify-center border border-[#A6C48A]/40 text-[#E2B93B] font-bold text-xs">
                  VR
                </div>
                <span className="text-sm font-bold text-[#F5F3E9] tracking-tight">Voice Roots Menu</span>
              </div>
              <button
                type="button"
                onClick={onMobileClose}
                aria-label="Close navigation drawer"
                className="p-1.5 rounded-lg border border-[#A6C48A]/30 bg-black/40 text-[#DCE9D7] hover:bg-[#1F5138] transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Navigation */}
            <div className="flex-1 overflow-y-auto px-3 py-2 scrollbar-thin">
              {renderNavLinks(true)}
            </div>

            {/* Drawer Footer */}
            <div className="p-4 border-t border-[#A6C48A]/20 bg-[#0B2118]/80 text-center text-[11px] text-[#A6C48A]/70">
              Preserving Indigenous Oral Heritage with AI
            </div>
          </div>
        </div>
      )}
    </>
  );
}
