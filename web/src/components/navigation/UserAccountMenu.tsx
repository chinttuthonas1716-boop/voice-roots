"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  User,
  LogOut,
  ShieldCheck,
  Sparkles,
  Settings,
  UserCheck,
  ChevronDown,
  Layers,
  Award,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  getCurrentUser,
  logoutUser,
  loginUser,
  DEMO_USERS,
  type UserProfile,
} from "@/lib/auth";

export function UserAccountMenu() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setUser(getCurrentUser());
  }, [pathname]);

  // Close on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close on Escape key
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("keydown", handleKeyDown);
      return () => document.removeEventListener("keydown", handleKeyDown);
    }
  }, [isOpen]);

  const handleLogout = () => {
    logoutUser();
    setUser(null);
    setIsOpen(false);
    router.push("/login");
  };

  const handleSwitchRole = (demoEmail: string) => {
    try {
      const switched = loginUser(demoEmail);
      setUser(switched);
      setIsOpen(false);
      router.refresh();
    } catch {
      // fallback
    }
  };

  // If not logged in, render Sign In button
  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link
          href="/login"
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#A6C48A]/35 bg-[#1F5138]/50 hover:bg-[#A6C48A] text-xs font-semibold text-[#F5F3E9] hover:text-[#102B20] transition-all duration-200 shadow-sm"
        >
          <User className="h-3.5 w-3.5" />
          <span>Sign In</span>
        </Link>
      </div>
    );
  }

  const roleBadgeColors: Record<string, string> = {
    reviewer: "bg-amber-500/20 text-amber-300 border-amber-500/40",
    admin: "bg-purple-500/20 text-purple-300 border-purple-500/40",
    contributor: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
    researcher: "bg-cyan-500/20 text-cyan-300 border-cyan-500/40",
    listener: "bg-blue-500/20 text-blue-300 border-blue-500/40",
    guest: "bg-zinc-500/20 text-zinc-300 border-zinc-500/40",
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label="User account menu"
        className="flex items-center gap-2 p-1 pl-1.5 pr-2.5 rounded-full border border-[#A6C48A]/30 bg-[#163B2C]/40 hover:bg-[#1F5138]/60 hover:border-[#A6C48A]/50 transition select-none"
      >
        {/* Avatar Circle */}
        <div className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-tr from-[#102B20] to-[#1F5138] border border-[#A6C48A]/40 text-[11px] font-bold text-[#A6C48A] shadow-inner">
          {user.avatarInitials || user.name.slice(0, 2).toUpperCase()}
        </div>

        {/* User Name & Role */}
        <div className="hidden sm:flex flex-col text-left leading-none">
          <span className="text-xs font-semibold text-[#F5F3E9] max-w-[100px] truncate">
            {user.name.split(" ")[0]}
          </span>
          <span className="text-[9px] font-mono uppercase tracking-wider text-[#A6C48A]/75 mt-0.5">
            {user.role}
          </span>
        </div>

        <ChevronDown
          className={`h-3 w-3 text-[#A6C48A]/70 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-[#E2B93B]" : ""
          }`}
        />
      </button>

      {/* Account Menu Dropdown Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 top-full z-50 mt-1.5 w-72 rounded-2xl border border-[#A6C48A]/25 bg-[#091E15]/95 backdrop-blur-2xl p-3 shadow-2xl shadow-black/80"
          >
            {/* User Profile Header Card */}
            <div className="p-2.5 rounded-xl bg-[#102B20]/80 border border-[#A6C48A]/20 mb-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-bold text-[#F5F3E9] truncate">{user.name}</p>
                    {user.verifiedElder && (
                      <span title="Verified Elder Custodian" className="shrink-0 flex items-center">
                        <Award className="h-3.5 w-3.5 text-[#E2B93B]" />
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-[#A6C48A]/80 font-mono truncate">{user.email}</p>
                  {user.clanOrCommunity && (
                    <p className="text-[10px] text-[#DCE9D7]/70 italic truncate mt-0.5">
                      {user.clanOrCommunity}
                    </p>
                  )}
                </div>

                <span
                  className={`shrink-0 px-2 py-0.5 rounded-md text-[9px] font-mono font-bold uppercase border ${
                    roleBadgeColors[user.role] || "bg-zinc-500/20 text-zinc-300"
                  }`}
                >
                  {user.role}
                </span>
              </div>
            </div>

            {/* Menu Links */}
            <div className="flex flex-col gap-1 pb-2 border-b border-[#A6C48A]/15 text-xs">
              <Link
                href="/dashboard"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[#F5F3E9] hover:bg-[#163B2C]/50 hover:text-white transition"
              >
                <Sparkles className="h-4 w-4 text-[#E2B93B]" />
                <span>My Recordings & Vault</span>
              </Link>

              <Link
                href="/profile"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[#F5F3E9] hover:bg-[#163B2C]/50 hover:text-white transition"
              >
                <UserCheck className="h-4 w-4 text-[#A6C48A]" />
                <span>Heritage Profile & Consent</span>
              </Link>

              <Link
                href="/settings"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-[#F5F3E9] hover:bg-[#163B2C]/50 hover:text-white transition"
              >
                <Settings className="h-4 w-4 text-[#A6C48A]" />
                <span>Account Settings</span>
              </Link>

              {(user.role === "reviewer" || user.role === "admin" || user.verifiedElder) && (
                <Link
                  href="/reviewer"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-950/60 transition"
                >
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  <span>Reviewer Moderation Queue</span>
                </Link>
              )}
            </div>

            {/* Demo Role Switcher for Evaluators */}
            <div className="pt-2 pb-1.5 border-b border-[#A6C48A]/15">
              <div className="flex items-center justify-between px-1 mb-1.5">
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#A6C48A]/70 flex items-center gap-1">
                  <Layers className="h-3 w-3" />
                  <span>Switch Role</span>
                </span>
                <span className="text-[9px] text-[#E2B93B]">1-Click Demo</span>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {DEMO_USERS.map((demo) => (
                  <button
                    key={demo.id}
                    type="button"
                    onClick={() => handleSwitchRole(demo.email)}
                    className={`text-left p-1.5 rounded-lg border text-[10px] transition ${
                      user.email === demo.email
                        ? "bg-[#1F5138] border-[#A6C48A]/60 text-white font-semibold"
                        : "bg-white/5 border-white/10 text-[#DCE9D7]/80 hover:bg-white/10"
                    }`}
                  >
                    <p className="truncate font-medium">{demo.name.split(" ")[0]}</p>
                    <p className="text-[9px] text-[#A6C48A] uppercase font-mono truncate">
                      {demo.role}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Log Out */}
            <div className="pt-2">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-rose-950/30 border border-rose-500/30 text-xs font-semibold text-rose-300 hover:bg-rose-950/60 transition"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Log Out</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
