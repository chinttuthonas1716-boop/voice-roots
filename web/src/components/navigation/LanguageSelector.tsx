"use client";

import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Globe, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppLanguage, SUPPORTED_LANGUAGES, type SupportedLanguageCode } from "@/lib/languageContext";

export function LanguageSelector() {
  const { appLanguage, setAppLanguage } = useAppLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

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

  const currentLangInfo = SUPPORTED_LANGUAGES[appLanguage] || SUPPORTED_LANGUAGES.en;

  const handleSelect = (code: SupportedLanguageCode) => {
    setAppLanguage(code);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={`Select language, current: ${currentLangInfo.name}`}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#A6C48A]/25 bg-[#163B2C]/40 text-xs font-semibold text-[#F5F3E9] hover:bg-[#1F5138]/60 hover:border-[#A6C48A]/45 transition select-none"
      >
        <Globe className="h-3.5 w-3.5 text-[#A6C48A]" />
        <span className="hidden sm:inline-block uppercase tracking-wider">{appLanguage}</span>
        <span className="sm:hidden">{currentLangInfo.nativeName.slice(0, 3)}</span>
        <ChevronDown
          className={`h-3 w-3 text-[#A6C48A]/70 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-[#E2B93B]" : ""
          }`}
        />
      </button>

      {/* Language Dropdown List */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 top-full z-50 mt-1.5 w-48 rounded-2xl border border-[#A6C48A]/25 bg-[#091E15]/95 backdrop-blur-2xl p-1.5 shadow-2xl shadow-black/70"
            role="listbox"
          >
            <div className="px-2.5 py-1 mb-1 border-b border-[#A6C48A]/15 text-[9px] font-mono uppercase tracking-widest text-[#A6C48A]/70">
              Interface Language
            </div>

            <div className="flex flex-col gap-0.5">
              {(Object.keys(SUPPORTED_LANGUAGES) as SupportedLanguageCode[]).map((code) => {
                const info = SUPPORTED_LANGUAGES[code];
                const isSelected = appLanguage === code;

                return (
                  <button
                    key={code}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(code)}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition ${
                      isSelected
                        ? "bg-[#1F5138] text-white font-semibold"
                        : "text-[#DCE9D7]/85 hover:bg-[#163B2C]/40 hover:text-white"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm" aria-hidden="true">
                        {info.flag}
                      </span>
                      <div className="text-left">
                        <span className="block font-medium">{info.nativeName}</span>
                        <span className="block text-[10px] text-[#A6C48A]/70">{info.name}</span>
                      </div>
                    </div>

                    {isSelected && <Check className="h-3.5 w-3.5 text-[#E2B93B]" />}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
