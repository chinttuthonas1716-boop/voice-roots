"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, LucideIcon } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export interface NavDropdownItem {
  href: string;
  label: string;
  description?: string;
  icon: LucideIcon;
  badge?: string;
  external?: boolean;
}

interface NavDropdownProps {
  label: string;
  icon?: LucideIcon;
  items: NavDropdownItem[];
  align?: "left" | "right";
  isOpen?: boolean;
  onToggle?: () => void;
  onOpen?: () => void;
  onClose?: () => void;
}

export function NavDropdown({
  label,
  icon: Icon,
  items,
  align = "left",
  isOpen: controlledIsOpen,
  onToggle,
  onOpen,
  onClose,
}: NavDropdownProps) {
  const pathname = usePathname();
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastOpenTimeRef = useRef<number>(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const isControlled = typeof controlledIsOpen === "boolean";
  const isOpen = isControlled ? controlledIsOpen : internalIsOpen;

  const setOpen = (val: boolean) => {
    if (!isControlled) {
      setInternalIsOpen(val);
    }
    if (val) {
      lastOpenTimeRef.current = Date.now();
      onOpen?.();
    } else {
      onClose?.();
    }
  };

  // Check if any child item is active
  const isChildActive = items.some(
    (item) => pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href))
  );

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close on Escape key
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("keydown", handleKeyDown);
      return () => document.removeEventListener("keydown", handleKeyDown);
    }
  }, [isOpen]);

  // Close on navigation
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const handleMouseEnter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setOpen(true);
  };

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => {
      setOpen(false);
    }, 200);
  };

  const handleButtonClick = () => {
    // If it was just opened by hover less than 450ms ago, keep it open!
    if (isOpen && Date.now() - lastOpenTimeRef.current < 450) {
      return;
    }
    if (onToggle) {
      onToggle();
    } else {
      setOpen(!isOpen);
    }
  };

  return (
    <div
      ref={containerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="relative"
    >
      <button
        type="button"
        onClick={handleButtonClick}
        aria-expanded={isOpen}
        aria-haspopup="true"
        className={`group relative flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 select-none ${
          isChildActive
            ? "text-[#F5F3E9] font-semibold bg-[#163B2C]/50 border border-[#A6C48A]/30"
            : "text-[#A6C48A]/85 hover:text-[#F5F3E9] hover:bg-[#163B2C]/35"
        }`}
      >
        {Icon && (
          <Icon
            className={`h-4 w-4 transition-colors ${
              isChildActive ? "text-[#E2B93B]" : "text-[#A6C48A]/70 group-hover:text-[#A6C48A]"
            }`}
          />
        )}
        <span>{label}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-[#E2B93B]" : "text-[#A6C48A]/60 group-hover:text-[#F5F3E9]"
          }`}
        />

        {/* Active Golden Line indicator */}
        {isChildActive && (
          <motion.span
            layoutId="nav-indicator-gold"
            className="absolute bottom-0 left-2.5 right-2.5 h-[2px] bg-[#E2B93B] rounded-full shadow-[0_0_8px_rgba(226,185,59,0.8)]"
            transition={{ type: "spring", stiffness: 350, damping: 30 }}
          />
        )}
      </button>

      {/* Dropdown Menu Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className={`absolute top-full z-50 mt-1.5 w-72 rounded-2xl border border-[#A6C48A]/25 bg-[#091E15]/95 backdrop-blur-2xl p-2 shadow-2xl shadow-black/70 ${
              align === "right" ? "right-0" : "left-0"
            }`}
            role="menu"
            aria-orientation="vertical"
          >
            {/* Header label in dropdown */}
            <div className="px-3 py-1.5 mb-1 border-b border-[#A6C48A]/15 text-[10px] font-mono uppercase tracking-widest text-[#A6C48A]/70 flex items-center justify-between">
              <span>{label} Navigation</span>
              <span className="text-[9px] text-[#E2B93B]">Voice Roots</span>
            </div>

            <div className="flex flex-col gap-1">
              {items.map((item) => {
                const ItemIcon = item.icon;
                const isItemActive =
                  pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));

                const content = (
                  <div
                    className={`flex items-start gap-3 p-2.5 rounded-xl transition-all duration-150 group ${
                      isItemActive
                        ? "bg-[#1F5138]/70 border border-[#A6C48A]/40 text-[#F5F3E9]"
                        : "hover:bg-[#163B2C]/40 text-[#DCE9D7]/85 hover:text-white"
                    }`}
                  >
                    {/* Item Icon Box */}
                    <div
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border transition-colors ${
                        isItemActive
                          ? "bg-[#102B20] border-[#E2B93B]/60 text-[#E2B93B]"
                          : "bg-[#102B20]/60 border-[#A6C48A]/20 text-[#A6C48A] group-hover:border-[#A6C48A]/40 group-hover:text-[#F5F3E9]"
                      }`}
                    >
                      <ItemIcon className="h-4 w-4" />
                    </div>

                    {/* Text Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1.5">
                        <span
                          className={`text-xs font-semibold truncate ${
                            isItemActive ? "text-white" : "text-[#F5F3E9] group-hover:text-white"
                          }`}
                        >
                          {item.label}
                        </span>
                        {item.badge && (
                          <span className="shrink-0 px-1.5 py-0.5 rounded-md text-[9px] font-mono font-bold bg-[#E2B93B]/15 text-[#E2B93B] border border-[#E2B93B]/30 uppercase">
                            {item.badge}
                          </span>
                        )}
                      </div>
                      {item.description && (
                        <p className="text-[11px] text-[#A6C48A]/75 group-hover:text-[#A6C48A] leading-tight line-clamp-1 mt-0.5">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>
                );

                return item.external ? (
                  <a
                    key={item.href}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className="focus:outline-none focus:ring-1 focus:ring-[#A6C48A] rounded-xl"
                  >
                    {content}
                  </a>
                ) : (
                  <Link
                    key={item.href}
                    href={item.href}
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className="focus:outline-none focus:ring-1 focus:ring-[#A6C48A] rounded-xl"
                  >
                    {content}
                  </Link>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
