"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Mic,
  Upload,
  BookOpen,
  Sparkles,
  Compass,
  User,
  Menu,
  X,
  Languages,
} from "lucide-react";
import { GlassButton } from "./GlassButton";
import { AppLanguageSelector } from "@/components/ui/AppLanguageSelector";

export const GlassNavbar: React.FC = () => {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { label: "Explore", href: "/explore", icon: Compass },
    { label: "Archive", href: "/archive", icon: BookOpen },
    { label: "Record", href: "/record", icon: Mic },
    { label: "Upload", href: "/upload", icon: Upload },
    { label: "Translate", href: "/translate", icon: Languages },
  ];

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
        scrolled
          ? "bg-[#10251C]/90 backdrop-blur-xl border-b border-[#8DA77A]/20 shadow-[0_12px_40px_rgba(0,0,0,0.6)] py-3"
          : "bg-transparent border-b border-transparent py-4"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          {/* Logo & Identity */}
          <Link
            href="/"
            className="flex items-center gap-3 group select-none outline-none"
          >
            <div className="relative w-10 h-10 rounded-xl bg-[#254735] flex items-center justify-center shadow-[0_0_20px_rgba(141,167,122,0.25)] border border-[#8DA77A]/40 group-hover:scale-105 transition-transform duration-200">
              <span className="text-xl">🌿</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold tracking-tight text-[#F3F0E7] group-hover:text-[#8DA77A] transition-colors">
                  VOICE ROOTS
                </span>
                <span className="hidden sm:inline-block text-[10px] tracking-widest px-2 py-0.5 rounded-full bg-[#B9A77D]/15 text-[#B9A77D] border border-[#B9A77D]/35 uppercase font-semibold">
                  Heritage AI
                </span>
              </div>
              <p className="text-[10px] text-[#DCE4D1] tracking-wider uppercase font-medium">
                Indigenous Oral Archive
              </p>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 bg-[#173629]/60 border border-[#8DA77A]/20 rounded-2xl p-1.5 backdrop-blur-md">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all duration-200 ${
                    isActive
                      ? "bg-[#254735] text-[#F3F0E7] shadow-[0_2px_12px_rgba(0,0,0,0.3)] border border-[#8DA77A]/30"
                      : "text-[#DCE4D1] hover:text-[#F3F0E7] hover:bg-[#173629]"
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 ${
                      isActive ? "text-[#B9A77D]" : "text-[#DCE4D1]/70"
                    }`}
                  />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Controls: Language Selector, AI Trigger, Login */}
          <div className="hidden sm:flex items-center gap-3">
            <AppLanguageSelector />

            <Link href="/login">
              <GlassButton
                variant={pathname === "/login" ? "primary" : "secondary"}
                size="sm"
                leftIcon={<User className="w-3.5 h-3.5" />}
                className="text-xs"
              >
                Sign In
              </GlassButton>
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex sm:hidden items-center gap-2">
            <AppLanguageSelector />
            <GlassButton
              variant="icon"
              size="icon"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle navigation menu"
              className="w-10 h-10 min-w-[40px] min-h-[40px]"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5 text-[#F3F0E7]" />
              ) : (
                <Menu className="w-5 h-5 text-[#F3F0E7]" />
              )}
            </GlassButton>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="sm:hidden border-b border-[#8DA77A]/20 bg-[#10251C]/98 backdrop-blur-2xl px-4 py-4 space-y-2 animate-in slide-in-from-top-2 duration-200">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-[#254735] text-[#F3F0E7] border border-[#8DA77A]/40"
                    : "text-[#DCE4D1] hover:bg-[#173629] hover:text-[#F3F0E7]"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-[#B9A77D]" : "text-[#DCE4D1]/70"}`} />
                <span>{link.label}</span>
              </Link>
            );
          })}
          <div className="pt-2 border-t border-[#8DA77A]/20">
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-[#254735] hover:bg-[#173629] border border-[#8DA77A]/50 text-[#F3F0E7] font-bold text-sm shadow-[0_4px_16px_rgba(37,71,53,0.35)]"
            >
              <User className="w-4 h-4" />
              <span>Sign In / Join</span>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};

