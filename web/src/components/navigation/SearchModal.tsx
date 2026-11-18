"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Search, X, BookOpen, Sparkles, ArrowRight, CornerDownLeft } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SearchModal({ isOpen, onClose }: SearchModalProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  // Keyboard shortcut listener (Cmd+K / Ctrl+K)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        if (isOpen) {
          onClose();
        } else {
          // Trigger open
        }
      }
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onClose();
      router.push(`/dictionary?q=${encodeURIComponent(query.trim())}`);
    }
  };

  const handleSuggestionClick = (term: string) => {
    onClose();
    router.push(`/dictionary?q=${encodeURIComponent(term)}`);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 sm:pt-28 px-4 bg-black/70 backdrop-blur-md">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-xl rounded-3xl border border-[#A6C48A]/30 bg-[#091E15]/95 backdrop-blur-2xl p-6 shadow-2xl shadow-black/80 relative"
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="absolute top-5 right-5 grid h-8 w-8 place-items-center rounded-xl bg-white/5 border border-white/10 text-[#A6C48A] hover:bg-white/10 hover:text-white transition"
              aria-label="Close search"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Modal Header */}
            <div className="flex items-center gap-2 mb-4">
              <div className="grid h-8 w-8 place-items-center rounded-xl bg-[#1F5138]/60 border border-[#A6C48A]/30 text-[#E2B93B]">
                <Search className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#F5F3E9]">Search Indigenous Lexicons & Audio</h2>
                <p className="text-[11px] text-[#A6C48A]/80 font-mono">
                  Gondi, Koya, Santhali, Lambadi & 40+ Oral Tongues
                </p>
              </div>
            </div>

            {/* Search Input Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#A6C48A]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Type word, translation, or concept (e.g. Mahua, Velle, Forest)..."
                  autoFocus
                  className="w-full rounded-2xl bg-black/40 border border-[#A6C48A]/35 pl-11 pr-20 py-3.5 text-sm text-[#F5F3E9] placeholder:text-[#A6C48A]/45 focus:outline-none focus:ring-2 focus:ring-[#A6C48A] transition shadow-inner"
                />
                <button
                  type="submit"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#1F5138] hover:bg-[#A6C48A] text-[#F5F3E9] hover:text-[#102B20] text-xs font-semibold transition"
                >
                  <span>Search</span>
                  <CornerDownLeft className="h-3 w-3" />
                </button>
              </div>

              {/* Suggestions */}
              <div>
                <span className="block text-[10px] font-mono uppercase tracking-wider text-[#A6C48A]/70 mb-2">
                  Popular Searches
                </span>
                <div className="flex flex-wrap gap-2">
                  {[
                    "వెల్లే (Velle - Abundance)",
                    "మరుమ్ (Marum - Tree)",
                    "Gondi Creation Chants",
                    "Koya Ethnobotany",
                    "OCAP Consent",
                    "WER/CER Benchmarks",
                  ].map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => handleSuggestionClick(term)}
                      className="px-2.5 py-1 rounded-lg text-xs bg-white/5 border border-white/10 text-[#DCE9D7]/85 hover:bg-[#1F5138]/50 hover:text-white hover:border-[#A6C48A]/40 transition flex items-center gap-1.5"
                    >
                      <Sparkles className="h-3 w-3 text-[#E2B93B]" />
                      <span>{term}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Footer hint */}
              <div className="pt-2 border-t border-[#A6C48A]/15 flex items-center justify-between text-[11px] text-[#A6C48A]/60 font-mono">
                <span>Press Enter to search Dictionary</span>
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-white/10 border border-white/10 text-[10px]">
                    ESC
                  </kbd>{" "}
                  to close
                </span>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
