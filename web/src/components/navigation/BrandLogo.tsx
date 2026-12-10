"use client";

import React from "react";
import Link from "next/link";

interface BrandLogoProps {
  showTagline?: boolean;
  className?: string;
}

export function BrandLogo({ showTagline = true, className = "" }: BrandLogoProps) {
  return (
    <Link
      href="/"
      className={`group flex items-center gap-3 text-[#F5F3E9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A6C48A] rounded-2xl transition select-none ${className}`}
      aria-label="Voice Roots — Home"
    >
      {/* Botanical Seed & Sound Wave Icon Badge */}
      <div className="relative grid h-10 w-10 sm:h-11 sm:w-11 place-items-center rounded-2xl bg-gradient-to-br from-[#1F5138] via-[#163B2C] to-[#0A2016] border border-[#A6C48A]/40 shadow-[0_0_20px_rgba(166,196,138,0.22)] group-hover:scale-105 group-hover:border-[#A6C48A]/70 group-hover:shadow-[0_0_25px_rgba(166,196,138,0.35)] transition-all duration-300">
        {/* Subtle glowing ring */}
        <span className="absolute inset-0 rounded-2xl bg-radial from-[#A6C48A]/20 to-transparent pointer-events-none" />
        
        {/* Stylized Botanical Leaf + Soundwave Mark */}
        <svg
          className="h-6 w-6 text-[#A6C48A] group-hover:text-[#F5F3E9] transition-colors duration-300"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {/* Sprouting leaf path */}
          <path d="M12 2a10 10 0 0 1 10 10c0 5.523-4.477 10-10 10S2 17.523 2 12A10 10 0 0 1 12 2z" className="opacity-20 fill-current" />
          <path d="M12 22V12" stroke="currentColor" strokeWidth="2.2" />
          <path d="M12 12c0-4.5 3.5-8 8-8-0.5 4.5-4 8-8 8z" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth="1.8" />
          <path d="M12 16c-3 0-5.5-2-6.5-5 2.5-.5 5 1 6.5 5z" fill="currentColor" fillOpacity="0.4" stroke="currentColor" strokeWidth="1.8" />
        </svg>

        {/* Ambient pulse beacon */}
        <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E2B93B] opacity-60" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#E2B93B]" />
        </span>
      </div>

      {/* Brand Text & Typography */}
      <div className="flex flex-col justify-center min-w-0">
        <div className="flex items-center gap-1.5 leading-none">
          <span className="font-extrabold text-sm sm:text-base lg:text-lg tracking-wider text-[#F5F3E9] font-sans uppercase group-hover:text-white transition truncate">
            VOICE ROOTS
          </span>
          <span className="h-1.5 w-1.5 rounded-full bg-[#E2B93B] shadow-[0_0_8px_rgba(226,185,59,0.9)] shrink-0" />
        </div>
        
        {showTagline && (
          <span className="text-[9px] sm:text-[10px] lg:text-[11px] font-mono tracking-widest text-[#A6C48A]/80 uppercase mt-0.5 hidden md:block group-hover:text-[#A6C48A] transition truncate">
            Oral Heritage & Data Sovereignty
          </span>
        )}
      </div>
    </Link>
  );
}
