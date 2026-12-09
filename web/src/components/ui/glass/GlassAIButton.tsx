"use client";

import React from "react";
import { Sparkles } from "lucide-react";

export interface GlassAIButtonProps {
  onClick: () => void;
  isOpen?: boolean;
  className?: string;
}

export const GlassAIButton: React.FC<GlassAIButtonProps> = ({
  onClick,
  isOpen = false,
  className = "",
}) => {
  return (
    <button
      onClick={onClick}
      aria-label="Open Voice Roots Cultural AI Assistant"
      className={`fixed bottom-24 right-5 sm:bottom-8 sm:right-8 z-30 flex items-center gap-2.5 px-4 sm:px-5 py-3 rounded-full bg-gradient-to-r from-[#173629]/95 via-[#254735]/90 to-[#10251C]/95 border border-[#8DA77A]/40 backdrop-blur-xl shadow-[0_8px_32px_rgba(37,71,53,0.45)] hover:shadow-[0_12px_40px_rgba(141,167,122,0.35)] hover:-translate-y-1 active:scale-95 transition-all duration-200 select-none outline-none focus-visible:ring-2 focus-visible:ring-[#8DA77A]/50 min-h-[48px] ${className}`}
    >
      <div className="relative">
        <Sparkles className="w-5 h-5 text-[#B9A77D] animate-pulse" />
        <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[#8DA77A] animate-ping" />
      </div>
      <div className="flex flex-col text-left">
        <span className="text-xs font-bold text-[#F3F0E7] tracking-wide flex items-center gap-1.5">
          Ask Heritage AI
        </span>
        <span className="text-[10px] text-[#DCE4D1] font-medium hidden sm:inline-block">
          Cultural Context & Meanings
        </span>
      </div>
    </button>
  );
};

