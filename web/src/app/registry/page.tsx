"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Globe2,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Clock,
  ExternalLink,
  BookOpen,
  Mic,
  Cpu,
  Volume2,
  Languages,
  ShieldCheck,
  ChevronRight,
  Info,
  Layers,
  Sparkles,
} from "lucide-react";
import { Navbar } from "@/components/ui/Navbar";
import {
  getAllLanguageResourceStatuses,
  getAllDatasetEntries,
  type LanguageResourceStatus,
  type LanguageClassificationStatus,
  type ResourceAuditStatus,
  type DatasetEntry,
} from "@/lib/datasetRegistry";

const CLASSIFICATION_FILTERS: { id: LanguageClassificationStatus | "ALL"; label: string; count?: number; color: string }[] = [
  { id: "ALL", label: "All Languages", color: "border-white/20 text-white" },
  { id: "DIGITAL_RESOURCES_AVAILABLE", label: "Digital Resources Available", color: "border-emerald-500/40 text-emerald-300" },
  { id: "LIMITED_DIGITAL_RESOURCES", label: "Limited Digital Resources", color: "border-amber-500/40 text-amber-300" },
  { id: "COMMUNITY_PRESERVATION_NEEDED", label: "Community Preservation Needed", color: "border-rose-500/40 text-rose-300" },
  { id: "NEEDS_ASSESSMENT", label: "Needs Assessment", color: "border-blue-500/40 text-blue-300" },
];

export default function LanguageRegistryPage() {
  const [languages] = useState<LanguageResourceStatus[]>(getAllLanguageResourceStatuses());
  const [datasets] = useState<DatasetEntry[]>(getAllDatasetEntries());

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<LanguageClassificationStatus | "ALL">("ALL");
  const [taskFilter, setTaskFilter] = useState<"all" | "asr" | "tts" | "translation">("all");
  const [familyFilter, setFamilyFilter] = useState<string>("all");
  const [activeDatasetModal, setActiveDatasetModal] = useState<DatasetEntry | null>(null);

  // Distinct language families
  const languageFamilies = useMemo(() => {
    const set = new Set(languages.map((l) => l.languageFamily));
    return Array.from(set);
  }, [languages]);

  // Filtered language list
  const filteredLanguages = useMemo(() => {
    return languages.filter((l) => {
      // 1. Status Filter
      if (selectedStatus !== "ALL" && l.classificationStatus !== selectedStatus) {
        return false;
      }

      // 2. Task Filter
      if (taskFilter === "asr" && l.asrStatus !== "available") return false;
      if (taskFilter === "tts" && l.ttsStatus !== "available") return false;
      if (taskFilter === "translation" && l.translationStatus !== "available") return false;

      // 3. Family Filter
      if (familyFilter !== "all" && l.languageFamily !== familyFilter) return false;

      // 4. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = l.languageName.toLowerCase().includes(q);
        const matchesNative = l.nativeName.toLowerCase().includes(q);
        const matchesCode = l.languageCode.toLowerCase().includes(q);
        const matchesRegion = l.statesOrRegions.some((r) => r.toLowerCase().includes(q));
        const matchesFamily = l.languageFamily.toLowerCase().includes(q);
        return matchesName || matchesNative || matchesCode || matchesRegion || matchesFamily;
      }

      return true;
    });
  }, [languages, selectedStatus, taskFilter, familyFilter, searchQuery]);

  const getStatusBadge = (status: LanguageClassificationStatus) => {
    switch (status) {
      case "DIGITAL_RESOURCES_AVAILABLE":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
            <CheckCircle2 className="h-3 w-3" /> Digital resources available
          </span>
        );
      case "LIMITED_DIGITAL_RESOURCES":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
            <AlertCircle className="h-3 w-3" /> Limited digital resources
          </span>
        );
      case "COMMUNITY_PRESERVATION_NEEDED":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-300">
            <Mic className="h-3 w-3" /> Community preservation needed
          </span>
        );
      case "NEEDS_ASSESSMENT":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-300">
            <HelpCircle className="h-3 w-3" /> Needs assessment
          </span>
        );
      case "OFFICIALLY_DOCUMENTED":
      default:
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3 py-1 text-xs font-semibold text-white/80">
            <Info className="h-3 w-3" /> Officially documented
          </span>
        );
    }
  };

  const getResourceAuditBadge = (status: ResourceAuditStatus, label: string) => {
    switch (status) {
      case "available":
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
            ✓ {label}
          </span>
        );
      case "limited":
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
            ~ {label} (limited)
          </span>
        );
      case "not_available":
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-white/5 border border-white/10 px-2 py-0.5 text-[11px] font-medium text-white/50">
            ✕ {label} (none)
          </span>
        );
      case "not_audited":
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 text-[11px] font-medium text-blue-300">
            ? {label} (unaudited)
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#10251C] pb-28 text-[#F3F0E7] font-sans">
      <Navbar />

      <main className="mx-auto max-w-7xl space-y-10 px-4 pt-24 sm:px-6 sm:pt-28 lg:px-8">
        {/* Header */}
        <header className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#173629] border border-[#8DA77A]/40 text-[#8DA77A] uppercase tracking-wider font-display">
              GLOBAL & REGIONAL LANGUAGE REGISTRY · DIGITAL RESOURCE ASSESSMENT
            </span>
            <span className="rounded-full border border-[#8DA77A]/30 bg-[#26312A] px-2.5 py-0.5 text-[10px] font-bold text-[#F3F0E7]">
              CENSUS, GLOTTOLOG & UNESCO BASELINES
            </span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#F3F0E7] font-serif font-serif-display">
            Global Language Registry & Digital Resource Status
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-[#DCE4D1] sm:text-base font-light">
            Tracking what is officially documented, what digital speech resources actually exist worldwide, and which low-resource oral languages require urgent community preservation. Grounded in international language repositories, national censuses, and customary elder councils.
          </p>
        </header>

        {/* Informational Methodology Banner */}
        <div className="forest-glass-panel p-6 rounded-2xl text-xs text-[#F3F0E7]/90 space-y-3">
          <div className="flex items-center gap-2 text-[#8DA77A] font-bold text-sm font-serif">
            <ShieldCheck className="h-5 w-5 text-[#8DA77A]" />
            <span>Voice Roots Evidence-Based Resource Classification Protocol</span>
          </div>
          <p className="leading-relaxed font-light text-[#DCE4D1]">
            A language being officially recognized in a government census does not guarantee digital speech resources, nor does low-resource status mean zero recordings exist. We audit five discrete evidence tiers: <strong>Speech-to-Text (ASR)</strong>, <strong>Text-to-Speech (TTS)</strong>, <strong>Translation Datasets</strong>, <strong>Living Community Audio</strong>, and <strong>Human-Verified Transcripts</strong>.
          </p>
          <div className="flex flex-wrap gap-4 pt-1 text-[11px] text-[#8DA77A]/90 border-t border-[#8DA77A]/20">
            <span>• National Baselines: Census of India (Table C-16), CIIL SPPEL</span>
            <span>• Global Repositories: UNESCO Atlas of World Languages, Glottolog, ISO 639-3</span>
            <span>• Public Acoustic Benchmarks: Mozilla Common Voice, Google FLEURS, IndicVoices, ELAR</span>
          </div>
        </div>

        {/* Filter Controls */}
        <section className="space-y-4 rounded-2xl border border-[#8DA77A]/25 bg-[#173629]/60 p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Search Input */}
            <div className="relative w-full max-w-md">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8DA77A]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search language, native name, state, family..."
                className="w-full rounded-full border border-[#8DA77A]/30 bg-[#26312A] pl-10 pr-4 py-2.5 text-xs text-[#F3F0E7] placeholder-[#DCE4D1]/60 outline-none focus:border-[#8DA77A]"
              />
            </div>

            {/* Quick Filters */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={taskFilter}
                onChange={(e) => setTaskFilter(e.target.value as any)}
                className="min-h-9 rounded-xl border border-[#8DA77A]/30 bg-[#26312A] px-3 text-xs text-[#F3F0E7] outline-none focus:border-[#8DA77A]"
              >
                <option value="all">All AI Tasks</option>
                <option value="asr">ASR (Speech-to-Text) Available</option>
                <option value="tts">TTS (Text-to-Speech) Available</option>
                <option value="translation">Translation Available</option>
              </select>

              <select
                value={familyFilter}
                onChange={(e) => setFamilyFilter(e.target.value)}
                className="min-h-9 rounded-xl border border-[#8DA77A]/30 bg-[#26312A] px-3 text-xs text-[#F3F0E7] outline-none focus:border-[#8DA77A]"
              >
                <option value="all">All Language Families</option>
                {languageFamilies.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Status Tabs */}
          <div className="flex flex-wrap gap-2 pt-2 border-t border-[#8DA77A]/20">
            {CLASSIFICATION_FILTERS.map((f) => {
              const active = selectedStatus === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedStatus(f.id)}
                  className={`min-h-9 rounded-full px-4 text-xs font-semibold transition border ${
                    active
                      ? "bg-[#254735] text-[#F3F0E7] border-[#8DA77A]/50 font-bold shadow-sm"
                      : `${f.color} hover:bg-white/5`
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Results Counter */}
        <div className="flex items-center justify-between text-xs text-[#DCE4D1] px-1">
          <span>
            Showing <strong>{filteredLanguages.length}</strong> of {languages.length} audited languages
          </span>
          <span className="text-[11px] text-[#DCE4D1]/60">
            Click any card to inspect dataset licenses, models, or contribute community recordings
          </span>
        </div>

        {/* Language Registry Grid */}
        <section className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-2">
          {filteredLanguages.map((item) => (
            <article
              key={item.languageCode}
              className="space-y-4 rounded-2xl border border-[#8DA77A]/20 bg-[#173629]/70 p-5 transition hover:border-[#8DA77A]/50 flex flex-col justify-between"
            >
              <div className="space-y-3">
                {/* Header: Title, Native Script & Badge */}
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#8DA77A]/20 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-xl font-bold text-[#F3F0E7]">
                        {item.languageName}
                      </h2>
                      <span className="font-serif text-sm text-[#B9A77D]">
                        {item.nativeName}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#DCE4D1] mt-0.5">
                      {item.languageFamily} · {item.statesOrRegions.join(", ")}
                    </p>
                  </div>

                  {getStatusBadge(item.classificationStatus)}
                </div>

                {/* Census 2011 Baseline Information */}
                <div className="rounded-xl border border-[#8DA77A]/20 bg-[#26312A]/80 p-3 space-y-1 text-xs">
                  <div className="flex items-center justify-between text-[#DCE4D1]">
                    <span className="font-semibold text-[#F3F0E7]">Census 2011 Population:</span>
                    <span className="font-mono font-bold text-[#B9A77D]">
                      {item.census2011Speakers !== null
                        ? item.census2011Speakers.toLocaleString("en-IN")
                        : "Documentation Intake"}
                    </span>
                  </div>
                  <p className="text-[10px] text-[#DCE4D1]/60 leading-tight">
                    {item.censusCitation} (Historical 2011 baseline; not current estimate)
                  </p>
                </div>

                {/* Classification Rationale */}
                <p className="text-xs text-[#DCE4D1] leading-relaxed">
                  {item.classificationReason}
                </p>

                {/* 5-Resource Audit Grid */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-[11px] font-semibold text-[#DCE4D1] uppercase tracking-wider block">
                    Digital Resource Audit:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {getResourceAuditBadge(item.asrStatus, "Speech-to-Text (ASR)")}
                    {getResourceAuditBadge(item.ttsStatus, "Text-to-Speech (TTS)")}
                    {getResourceAuditBadge(item.translationStatus, "Neural Translation")}
                    {getResourceAuditBadge(item.speechRecordingsStatus, "Community Audio")}
                    {getResourceAuditBadge(item.verifiedTranscriptsStatus, "Verified Transcripts")}
                  </div>
                </div>

                {/* Linked Datasets & Tested Models */}
                {item.datasetLinks.length > 0 && (
                  <div className="space-y-1 pt-1 border-t border-[#8DA77A]/15 text-[11px]">
                    <span className="text-[#DCE4D1] font-semibold">Linked Public Datasets:</span>
                    <div className="flex flex-wrap gap-2">
                      {item.datasetLinks.map((ds, idx) => (
                        <a
                          key={idx}
                          href={ds.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded border border-[#8DA77A]/30 bg-[#26312A] px-2 py-0.5 text-[#8DA77A] hover:text-[#DCE4D1] transition"
                        >
                          <span>{ds.name}</span>
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#8DA77A]/20 pt-4 mt-2">
                <Link
                  href={`/upload?language=${item.languageCode}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#254735] hover:bg-[#10251C] border border-[#8DA77A]/50 px-4 py-2 text-xs font-bold text-[#F3F0E7] transition shadow-sm"
                >
                  <Mic className="h-3.5 w-3.5" />
                  <span>Preserve an Oral Story</span>
                </Link>

                <Link
                  href={`/archive?language=${item.languageName.toLowerCase()}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#8DA77A]/30 bg-[#26312A] px-3 py-2 text-xs font-semibold text-[#F3F0E7] hover:bg-[#173629] transition"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[#8DA77A]" />
                  <span>View Living Archive</span>
                </Link>
              </div>
            </article>
          ))}
        </section>

        {/* Public Speech Datasets Registry Table Section */}
        <section className="space-y-5 rounded-2xl border border-[#8DA77A]/25 bg-[#173629]/70 p-6">
          <header className="space-y-1">
            <h2 className="text-xl font-bold text-[#F3F0E7] flex items-center gap-2">
              <Globe2 className="h-5 w-5 text-[#8DA77A]" />
              <span>Public Indian Speech Datasets & Licensing Matrix</span>
            </h2>
            <p className="text-xs text-[#DCE4D1]">
              Overview of public speech corpora evaluated for transfer learning. Checked for licensing, attribution conditions, and access restrictions before use.
            </p>
          </header>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-[#DCE4D1]">
              <thead className="border-b border-[#8DA77A]/20 bg-[#26312A] text-[#DCE4D1] font-semibold">
                <tr>
                  <th className="p-3">Dataset Name</th>
                  <th className="p-3">Primary Task</th>
                  <th className="p-3">License Terms</th>
                  <th className="p-3">Languages / Hours</th>
                  <th className="p-3">Source & Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#8DA77A]/15">
                {datasets.map((d) => (
                  <tr key={d.id} className="hover:bg-white/[0.02]">
                    <td className="p-3 font-semibold text-[#F3F0E7]">
                      <div>{d.name}</div>
                      <div className="text-[10px] text-[#DCE4D1]/70">{d.source}</div>
                    </td>
                    <td className="p-3">
                      <span className="rounded bg-[#26312A] border border-[#8DA77A]/20 px-2 py-0.5 text-[10px] font-mono text-[#DCE4D1]">
                        {d.task}
                      </span>
                    </td>
                    <td className="p-3">
                      <span className="text-[11px] text-[#B9A77D] font-mono">
                        {d.license}
                      </span>
                    </td>
                    <td className="p-3">
                      <div>{d.totalHoursEstimate}</div>
                      <div className="text-[10px] text-[#DCE4D1]/70">
                        {d.languagesCovered.slice(0, 3).join(", ")}
                        {d.languagesCovered.length > 3 && ` +${d.languagesCovered.length - 3} more`}
                      </div>
                    </td>
                    <td className="p-3">
                      <a
                        href={d.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#8DA77A] hover:underline"
                      >
                        <span>Access Dataset</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
