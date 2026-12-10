"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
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
  Info,
} from "lucide-react";
import { NavDropdown, type NavDropdownItem } from "./NavDropdown";

export function DesktopNavigation() {
  const pathname = usePathname();
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  // Studio dropdown items
  const studioItems: NavDropdownItem[] = [
    {
      href: "/record",
      label: "Record Voice",
      description: "Live 48 kHz studio mic capture with affirmative OCAP® consent",
      icon: Mic,
      badge: "48 kHz",
    },
    {
      href: "/upload",
      label: "Upload Audio",
      description: "Preserve master audio files with SHA-256 integrity checksums",
      icon: Upload,
      badge: "Lossless",
    },
    {
      href: "/dashboard",
      label: "My Recordings",
      description: "Sovereign Heritage Vault, playback, and passport generation",
      icon: Sparkles,
      badge: "Vault",
    },
  ];

  // Explore dropdown items
  const exploreItems: NavDropdownItem[] = [
    {
      href: "/explore",
      label: "Explore Languages",
      description: "Discover 44 indigenous, oral, and scheduled languages of India",
      icon: Globe2,
      badge: "44 Tongues",
    },
    {
      href: "/dictionary",
      label: "Dictionary",
      description: "Trilingual lexicons with cultural context and audio pronunciation",
      icon: BookOpen,
      badge: "Lexicon",
    },
    {
      href: "/archive",
      label: "Digital Archives",
      description: "Immutable community audio archive with elder verification",
      icon: HardDrive,
      badge: "Archives",
    },
  ];

  // Governance dropdown items
  const governanceItems: NavDropdownItem[] = [
    {
      href: "/registry",
      label: "Language Registry",
      description: "Official catalog of Dravidian, Munda, Tibeto-Burman & Indo-Aryan tongues",
      icon: Database,
      badge: "Registry",
    },
    {
      href: "/reviewer",
      label: "Reviewer Desk",
      description: "Elder moderation queue, phonetic verification & OCAP safeguards",
      icon: ShieldCheck,
      badge: "Council",
    },
    {
      href: "/flow",
      label: "OCAP® Data Protocol",
      description: "Ownership, Control, Access & Possession sovereign guidelines",
      icon: Lock,
      badge: "OCAP®",
    },
  ];

  // Docs & About dropdown items
  const docsAndAboutItems: NavDropdownItem[] = [
    {
      href: "/flow",
      label: "Know More (Flow)",
      description: "Dual-layer architecture, acoustic tokenization & elder verification",
      icon: Network,
      badge: "Architecture",
    },
    {
      href: "/docs",
      label: "API Docs",
      description: "Interactive OpenAPI / Swagger documentation & endpoints",
      icon: Code2,
      badge: "Swagger",
      external: true,
    },
    {
      href: "/about",
      label: "About Voice Roots",
      description: "Ethical manifesto, mission, and indigenous community partners",
      icon: TreePine,
      badge: "Manifesto",
    },
    {
      href: "/download",
      label: "Download Source",
      description: "Download verified full-stack project archive (.zip)",
      icon: Download,
      badge: "ZIP",
    },
  ];

  const isHomeActive = pathname === "/";
  const isTranslateActive = pathname === "/translate";

  return (
    <nav
      aria-label="Desktop primary navigation"
      onMouseLeave={() => setOpenMenu(null)}
      className="hidden lg:flex items-center gap-1 xl:gap-1.5"
    >
      {/* 1. Home Direct Link */}
      <Link
        href="/"
        onMouseEnter={() => setOpenMenu(null)}
        className={`group relative flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 select-none ${
          isHomeActive
            ? "text-[#F5F3E9] font-semibold bg-[#163B2C]/50 border border-[#A6C48A]/30"
            : "text-[#A6C48A]/85 hover:text-[#F5F3E9] hover:bg-[#163B2C]/35"
        }`}
      >
        <Home
          className={`h-4 w-4 transition-colors ${
            isHomeActive ? "text-[#E2B93B]" : "text-[#A6C48A]/70 group-hover:text-[#A6C48A]"
          }`}
        />
        <span>Home</span>

        {isHomeActive && (
          <motion.span
            layoutId="nav-indicator-gold"
            className="absolute bottom-0 left-2.5 right-2.5 h-[2px] bg-[#E2B93B] rounded-full shadow-[0_0_8px_rgba(226,185,59,0.8)]"
            transition={{ type: "spring", stiffness: 350, damping: 30 }}
          />
        )}
      </Link>

      {/* 2. Studio Dropdown (Record, Upload, My Recordings) */}
      <NavDropdown
        label="Studio"
        icon={Mic}
        items={studioItems}
        isOpen={openMenu === "studio"}
        onOpen={() => setOpenMenu("studio")}
        onClose={() => setOpenMenu((prev) => (prev === "studio" ? null : prev))}
        onToggle={() => setOpenMenu((prev) => (prev === "studio" ? null : "studio"))}
      />

      {/* 3. Translate Direct Link with WER/CER Badge */}
      <Link
        href="/translate"
        onMouseEnter={() => setOpenMenu(null)}
        className={`group relative flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 select-none ${
          isTranslateActive
            ? "text-[#F5F3E9] font-semibold bg-[#163B2C]/50 border border-[#A6C48A]/30"
            : "text-[#A6C48A]/85 hover:text-[#F5F3E9] hover:bg-[#163B2C]/35"
        }`}
      >
        <Languages
          className={`h-4 w-4 transition-colors ${
            isTranslateActive ? "text-[#E2B93B]" : "text-[#A6C48A]/70 group-hover:text-[#A6C48A]"
          }`}
        />
        <span>Translate</span>
        <span className="hidden xl:inline-block px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-[#E2B93B]/20 text-[#E2B93B] border border-[#E2B93B]/30">
          WER/CER
        </span>

        {isTranslateActive && (
          <motion.span
            layoutId="nav-indicator-gold"
            className="absolute bottom-0 left-2.5 right-2.5 h-[2px] bg-[#E2B93B] rounded-full shadow-[0_0_8px_rgba(226,185,59,0.8)]"
            transition={{ type: "spring", stiffness: 350, damping: 30 }}
          />
        )}
      </Link>

      {/* 4. Explore Dropdown (Languages, Dictionary, Archives) */}
      <NavDropdown
        label="Explore"
        icon={Globe2}
        items={exploreItems}
        isOpen={openMenu === "explore"}
        onOpen={() => setOpenMenu("explore")}
        onClose={() => setOpenMenu((prev) => (prev === "explore" ? null : prev))}
        onToggle={() => setOpenMenu((prev) => (prev === "explore" ? null : "explore"))}
      />

      {/* 5. Governance Dropdown (Registry, Reviewer, OCAP) */}
      <NavDropdown
        label="Governance"
        icon={ShieldCheck}
        items={governanceItems}
        isOpen={openMenu === "governance"}
        onOpen={() => setOpenMenu("governance")}
        onClose={() => setOpenMenu((prev) => (prev === "governance" ? null : prev))}
        onToggle={() => setOpenMenu((prev) => (prev === "governance" ? null : "governance"))}
      />

      {/* 6. Docs & About Dropdown (Know More, API Docs, About, Download) */}
      <NavDropdown
        label="Docs & About"
        icon={Info}
        items={docsAndAboutItems}
        align="right"
        isOpen={openMenu === "docs"}
        onOpen={() => setOpenMenu("docs")}
        onClose={() => setOpenMenu((prev) => (prev === "docs" ? null : prev))}
        onToggle={() => setOpenMenu((prev) => (prev === "docs" ? null : "docs"))}
      />
    </nav>
  );
}
