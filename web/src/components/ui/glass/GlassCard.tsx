"use client";

import React from "react";

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "elevated" | "accent" | "interactive";
  glow?: "none" | "amber" | "gold" | "violet" | "teal";
  children: React.ReactNode;
  className?: string;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  variant = "default",
  glow = "none",
  children,
  className = "",
  ...props
}) => {
  const baseClasses =
    "relative rounded-2xl backdrop-blur-xl border transition-all duration-300";

  const variantClasses = {
    default:
      "bg-[#173629]/80 border-[#8DA77A]/20 shadow-[0_8px_32px_0_rgba(0,0,0,0.5)]",
    elevated:
      "bg-[#254735]/90 border-[#8DA77A]/25 shadow-[0_16px_48px_0_rgba(0,0,0,0.65)]",
    accent:
      "bg-gradient-to-br from-[#173629]/95 via-[#254735]/80 to-[#10251C]/95 border-[#8DA77A]/35 shadow-[0_12px_40px_0_rgba(0,0,0,0.55)]",
    interactive:
      "bg-[#173629]/70 border-[#8DA77A]/20 hover:bg-[#254735]/85 hover:border-[#8DA77A]/50 hover:-translate-y-1 hover:shadow-[0_20px_50px_rgba(141,167,122,0.15)] cursor-pointer active:scale-[0.99]",
  };

  const glowClasses = {
    none: "",
    amber: "shadow-[0_0_30px_-5px_rgba(185,167,125,0.3)] border-[#B9A77D]/45",
    gold: "shadow-[0_0_30px_-5px_rgba(185,167,125,0.35)] border-[#B9A77D]/50",
    violet: "shadow-[0_0_30px_-5px_rgba(141,167,122,0.3)] border-[#8DA77A]/40",
    teal: "shadow-[0_0_30px_-5px_rgba(16,185,129,0.3)] border-emerald-500/40",
  };

  return (
    <div
      className={`${baseClasses} ${variantClasses[variant]} ${glowClasses[glow]} ${className}`}
      {...props}
    >
      {/* Subtle top specular sheen */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none rounded-t-2xl" />
      {children}
    </div>
  );
};

