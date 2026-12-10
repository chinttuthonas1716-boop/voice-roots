"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  X,
  Home,
  Mic,
  Upload,
  Sparkles,
  Languages,
  Globe2,
  BookOpen,
  HardDrive,
  ShieldCheck,
  Database,
  Lock,
  Code2,
  Network,
  TreePine,
  Download,
  User,
  LogOut,
  ChevronRight,
  Globe,
  Award,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { BrandLogo } from "./BrandLogo";
import { getCurrentUser, logoutUser, type UserProfile } from "@/lib/auth";
import { useAppLanguage, SUPPORTED_LANGUAGES, type SupportedLanguageCode } from "@/lib/languageContext";

interface MobileNavigationProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MobileNavigation({ isOpen, onClose }: MobileNavigationProps) {
  const pathname = usePathname();
  const [user, setUser] = useState<UserProfile | null>(null);
  const { appLanguage, setAppLanguage } = useAppLanguage();

  useEffect(() => {
    setUser(getCurrentUser());
  }, [pathname]);

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const handleLogout = () => {
    logoutUser();
    setUser(null);
    onClose();
  };

  const navSections = [
    {
      title: "Studio & Preservation",
      items: [
        {
          href: "/record",
          label: "Record Voice",
          desc: "Live 48 kHz studio mic capture",
          icon: Mic,
          badge: "48 kHz",
        },
        {
          href: "/upload",
          label: "Upload Audio",
          desc: "Master WAV/FLAC audio preservation",
          icon: Upload,
          badge: "Lossless",
        },
        {
          href: "/dashboard",
          label: "My Recordings",
          desc: "Heritage Vault & Passports",
          icon: Sparkles,
          badge: "Vault",
        },
      ],
    },
    {
      title: "Explore & Translation",
      items: [
        {
          href: "/translate",
          label: "Translate",
          desc: "Translation & WER/CER Evaluation",
          icon: Languages,
          badge: "WER/CER",
        },
        {
          href: "/explore",
          label: "Explore Languages",
          desc: "44 indigenous & regional tongues",
          icon: Globe2,
          badge: "44 Tongues",
        },
        {
          href: "/dictionary",
          label: "Dictionary",
          desc: "Trilingual lexicons & context",
          icon: BookOpen,
          badge: "Lexicon",
        },
        {
          href: "/archive",
          label: "Digital Archives",
          desc: "Sovereign recordings & OCAP®",
          icon: HardDrive,
          badge: "Archives",
        },
      ],
    },
    {
      title: "Governance & Review",
      items: [
        {
          href: "/registry",
          label: "Language Registry",
          desc: "44 tongues, scripts & dialects",
          icon: Database,
          badge: "Registry",
        },
        {
          href: "/reviewer",
          label: "Reviewer Desk",
          desc: "Elder moderation queue",
          icon: ShieldCheck,
          badge: "Council",
        },
        {
          href: "/flow",
          label: "OCAP® Protocols",
          desc: "Indigenous Data Sovereignty",
          icon: Lock,
          badge: "OCAP®",
        },
      ],
    },
    {
      title: "Documentation & About",
      items: [
        {
          href: "/flow",
          label: "Know More (Flow)",
          desc: "System Architecture & AI Layers",
          icon: Network,
          badge: "Guide",
        },
        {
          href: "/docs",
          label: "API Docs (Swagger)",
          desc: "Interactive OpenAPI documentation",
          icon: Code2,
          badge: "Swagger",
          external: true,
        },
        {
          href: "/about",
          label: "About Voice Roots",
          desc: "Ethical Manifesto & Mission",
          icon: TreePine,
          badge: "Manifesto",
        },
        {
          href: "/download",
          label: "Download Source (.zip)",
          desc: "Complete audited project package",
          icon: Download,
          badge: "ZIP",
        },
      ],
    },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          {/* Backdrop overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-md"
          />

          {/* Drawer panel */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 280 }}
            className="fixed inset-y-0 right-0 w-full max-w-sm bg-[#071A13] border-l border-[#A6C48A]/20 shadow-2xl flex flex-col z-50 overflow-hidden"
          >
            {/* Drawer Top Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#A6C48A]/20 bg-[#0B2118]/80 backdrop-blur-md">
              <BrandLogo showTagline={false} />
              <button
                type="button"
                onClick={onClose}
                className="grid h-9 w-9 place-items-center rounded-xl bg-white/5 border border-white/10 text-[#F5F3E9] hover:bg-white/10 transition"
                aria-label="Close navigation drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Navigation Body */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
              {/* Home Direct Button */}
              <Link
                href="/"
                onClick={onClose}
                className={`flex items-center justify-between p-3 rounded-2xl border transition ${
                  pathname === "/"
                    ? "bg-[#1F5138] border-[#A6C48A]/40 text-white font-bold"
                    : "bg-white/5 border-white/10 text-[#F5F3E9] hover:bg-white/10"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Home className="h-4 w-4 text-[#E2B93B]" />
                  <span className="text-sm">Home Page</span>
                </div>
                <ChevronRight className="h-4 w-4 text-[#A6C48A]" />
              </Link>

              {/* Categorized Nav Sections */}
              {navSections.map((sec) => (
                <div key={sec.title} className="space-y-1.5">
                  <span className="block px-1 text-[10px] font-mono uppercase tracking-widest text-[#A6C48A]/75">
                    {sec.title}
                  </span>

                  <div className="rounded-2xl border border-[#A6C48A]/20 bg-[#102B20]/60 p-1.5 divide-y divide-[#A6C48A]/10">
                    {sec.items.map((item) => {
                      const ItemIcon = item.icon;
                      const isItemActive =
                        pathname === item.href ||
                        (item.href !== "/" && pathname.startsWith(item.href));

                      const content = (
                        <div
                          className={`flex items-center justify-between p-2.5 rounded-xl transition ${
                            isItemActive
                              ? "bg-[#1F5138] text-white font-semibold"
                              : "text-[#DCE9D7]/90 hover:bg-[#163B2C]/50 hover:text-white"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`grid h-7 w-7 place-items-center rounded-lg border shrink-0 ${
                                isItemActive
                                  ? "bg-[#102B20] border-[#E2B93B]/60 text-[#E2B93B]"
                                  : "bg-white/5 border-white/10 text-[#A6C48A]"
                              }`}
                            >
                              <ItemIcon className="h-3.5 w-3.5" />
                            </div>
                            <div className="min-w-0">
                              <span className="block text-xs font-semibold truncate">
                                {item.label}
                              </span>
                              <span className="block text-[10px] text-[#A6C48A]/75 truncate">
                                {item.desc}
                              </span>
                            </div>
                          </div>

                          {item.badge && (
                            <span className="shrink-0 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-[#E2B93B]/15 text-[#E2B93B] border border-[#E2B93B]/30 uppercase ml-2">
                              {item.badge}
                            </span>
                          )}
                        </div>
                      );

                      return item.external ? (
                        <a
                          key={item.href}
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={onClose}
                        >
                          {content}
                        </a>
                      ) : (
                        <Link key={item.href} href={item.href} onClick={onClose}>
                          {content}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* Language Switcher Section */}
              <div className="space-y-2 pt-2 border-t border-[#A6C48A]/15">
                <div className="flex items-center gap-1.5 px-1 text-[10px] font-mono uppercase tracking-widest text-[#A6C48A]/75">
                  <Globe className="h-3 w-3" />
                  <span>Interface Language</span>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {(Object.keys(SUPPORTED_LANGUAGES) as SupportedLanguageCode[]).map((code) => {
                    const info = SUPPORTED_LANGUAGES[code];
                    const isSelected = appLanguage === code;

                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setAppLanguage(code)}
                        className={`p-2 rounded-xl text-xs flex flex-col items-center justify-center border transition ${
                          isSelected
                            ? "bg-[#1F5138] border-[#A6C48A] text-white font-bold"
                            : "bg-white/5 border-white/10 text-[#DCE9D7]/80 hover:bg-white/10"
                        }`}
                      >
                        <span className="text-sm">{info.flag}</span>
                        <span className="text-[11px] font-medium mt-0.5 truncate">
                          {info.nativeName}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Drawer Bottom User Section */}
            <div className="p-4 border-t border-[#A6C48A]/20 bg-[#0B2118]/90">
              {user ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="grid h-8 w-8 place-items-center rounded-full bg-[#1F5138] border border-[#A6C48A]/40 text-xs font-bold text-[#A6C48A]">
                        {user.avatarInitials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#F5F3E9] truncate flex items-center gap-1">
                          <span>{user.name}</span>
                          {user.verifiedElder && <Award className="h-3 w-3 text-[#E2B93B]" />}
                        </p>
                        <p className="text-[10px] text-[#A6C48A]/75 font-mono uppercase truncate">
                          {user.roleTitle}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="p-1.5 rounded-lg bg-rose-950/40 border border-rose-500/30 text-rose-300 hover:bg-rose-950/70 transition"
                      title="Log Out"
                    >
                      <LogOut className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <Link
                      href="/dashboard"
                      onClick={onClose}
                      className="p-2 rounded-xl bg-white/5 border border-white/10 text-center font-medium text-[#F5F3E9] hover:bg-white/10 transition"
                    >
                      My Vault
                    </Link>
                    <Link
                      href="/profile"
                      onClick={onClose}
                      className="p-2 rounded-xl bg-white/5 border border-white/10 text-center font-medium text-[#F5F3E9] hover:bg-white/10 transition"
                    >
                      Profile
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Link
                    href="/login"
                    onClick={onClose}
                    className="flex-1 py-2.5 rounded-full bg-[#1F5138] hover:bg-[#A6C48A] text-[#F5F3E9] hover:text-[#102B20] text-xs font-bold uppercase tracking-wider text-center transition shadow-md"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/signup"
                    onClick={onClose}
                    className="flex-1 py-2.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-[#F5F3E9] text-xs font-bold uppercase tracking-wider text-center transition"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
