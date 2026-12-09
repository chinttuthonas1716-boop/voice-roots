"use client";

import React from "react";

export interface GlassBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "gold" | "amber" | "teal" | "violet" | "emerald" | "neutral" | "danger";
  size?: "sm" | "md";
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const GlassBadge: React.FC<GlassBadgeProps> = ({
  variant = "gold",
  size = "md",
  icon,
  children,
  className = "",
  ...props
}) => {
  const sizeClasses = {
    sm: "text-[11px] px-2.5 py-0.5 rounded-full gap-1",
    md: "text-xs px-3 py-1 rounded-full gap-1.5",
  };

  const variantClasses = {
    gold:
      "bg-[#B9A77D]/15 text-[#B9A77D] border border-[#B9A77D]/35 shadow-[0_0_12px_rgba(185,167,125,0.20)]",
    amber:
      "bg-[#B9A77D]/15 text-[#B9A77D] border border-[#B9A77D]/30 shadow-[0_0_12px_rgba(185,167,125,0.20)]",
    teal:
      "bg-[#8DA77A]/15 text-[#8DA77A] border border-[#8DA77A]/30 shadow-[0_0_12px_rgba(141,167,122,0.20)]",
    violet:
      "bg-[#254735]/60 text-[#DCE4D1] border border-[#8DA77A]/30 shadow-[0_0_12px_rgba(141,167,122,0.15)]",
    emerald:
      "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-[0_0_12px_rgba(16,185,129,0.20)]",
    danger:
      "bg-[#E05A6F]/15 text-[#E05A6F] border border-[#E05A6F]/30 shadow-[0_0_12px_rgba(224,90,111,0.20)]",
    neutral:
      "bg-[#26312A] text-[#DCE4D1] border border-[#8DA77A]/20 shadow-[0_0_12px_rgba(0,0,0,0.25)]",
  };

  return (
    <span
      className={`inline-flex items-center font-medium backdrop-blur-md transition-colors ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
      {...props}
    >
      {icon && <span className="inline-flex shrink-0">{icon}</span>}
      {children}
    </span>
  );
};

