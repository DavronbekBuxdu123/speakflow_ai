"use client";

import {
  BarChart3,
  BookOpen,
  History,
  MessageSquare,
  SlidersHorizontal,
  Sparkles,
  Timer,
  Cpu,
} from "lucide-react";
import { CEFR_LEVELS, LANGUAGE_META } from "@/lib/constants";
import { cn, formatDuration } from "@/lib/utils";
import type {
  CefrLevel,
  LearningLanguage,
  ServerConfigResponse,
} from "@/types/tutor";

export type AppTab = "studio" | "history" | "vocab" | "progress";

interface HeaderBarProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  language: LearningLanguage;
  onLanguageChange: (lang: LearningLanguage) => void;
  level: CefrLevel;
  onLevelChange: (lvl: CefrLevel) => void;
  elapsedSeconds: number;
  sessionActive: boolean;
  serverConfig: ServerConfigResponse | null;
  onOpenVoiceSettings: () => void;
  onOpenProviderSettings: () => void;
  vocabCount: number;
}

const NAV_TABS: { id: AppTab; labelUz: string; icon: React.ReactNode }[] = [
  { id: "studio", labelUz: "Suhbat", icon: <MessageSquare className="h-4 w-4" aria-hidden="true" /> },
  { id: "history", labelUz: "Tarix", icon: <History className="h-4 w-4" aria-hidden="true" /> },
  { id: "vocab", labelUz: "Lug'at", icon: <BookOpen className="h-4 w-4" aria-hidden="true" /> },
  { id: "progress", labelUz: "Progress", icon: <BarChart3 className="h-4 w-4" aria-hidden="true" /> },
];

export function HeaderBar({
  activeTab,
  onTabChange,
  language,
  onLanguageChange,
  level,
  onLevelChange,
  elapsedSeconds,
  sessionActive,
  serverConfig,
  onOpenVoiceSettings,
  onOpenProviderSettings,
  vocabCount,
}: HeaderBarProps) {
  const hasProvider = Boolean(serverConfig?.hasAnyProvider);

  return (
    <header className="sticky top-0 z-30 border-b border-sky-400/18 bg-[#060d1f]/88 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-700 shadow-[0_0_24px_-4px_rgba(56,189,248,0.65)]">
            <Sparkles className="h-4 w-4 text-white" aria-hidden="true" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold tracking-tight text-white sm:text-base">
                SpeakFlow AI
              </span>
              {sessionActive && (
                <span
                  aria-label="Suhbat davomiyligi"
                  className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-200"
                >
                  <Timer className="h-3 w-3" aria-hidden="true" />
                  {formatDuration(elapsedSeconds)}
                </span>
              )}
            </div>
            <p className="hidden text-[11px] text-slate-400 sm:block">
              Ovozli shaxsiy til ustozi
            </p>
          </div>
        </div>

        {/* Center Tabs (desktop) */}
        <nav
          aria-label="Asosiy bo'limlar"
          className="hidden items-center gap-1 rounded-2xl border border-sky-400/18 bg-[#0b1630]/90 p-1 md:flex"
        >
          {NAV_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => onTabChange(tab.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer",
                  active
                    ? "bg-gradient-to-b from-sky-500/25 to-blue-600/25 text-white border border-sky-400/35"
                    : "text-slate-300 border border-transparent hover:bg-sky-500/10 hover:text-white"
                )}
              >
                {tab.icon}
                <span>{tab.labelUz}</span>
                {tab.id === "vocab" && vocabCount > 0 && (
                  <span className="ml-0.5 rounded-full bg-sky-500/25 px-1.5 py-0 text-[10px] font-semibold text-sky-200">
                    {vocabCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Controls */}
        <div className="flex items-center gap-2">
          {/* Language Switcher */}
          <div
            role="group"
            aria-label="O'rganilayotgan til"
            className="inline-flex rounded-xl border border-sky-400/25 bg-[#0b1630] p-0.5"
          >
            {(["en", "ru"] as LearningLanguage[]).map((lang) => {
              const selected = language === lang;
              return (
                <button
                  key={lang}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onLanguageChange(lang)}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer",
                    selected
                      ? "bg-sky-500 text-slate-950"
                      : "text-slate-300 hover:text-white"
                  )}
                >
                  {LANGUAGE_META[lang].flagCode}
                </button>
              );
            })}
          </div>

          {/* CEFR Level selector */}
          <label className="sr-only" htmlFor="cefr-level-select">
            Bilim darajasi
          </label>
          <select
            id="cefr-level-select"
            value={level}
            onChange={(e) => onLevelChange(e.target.value as CefrLevel)}
            title="CEFR darajasi"
            className="h-8 rounded-xl border border-sky-400/25 bg-[#0b1630] px-2.5 text-xs font-semibold text-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer"
          >
            {CEFR_LEVELS.map((l) => (
              <option key={l.id} value={l.id} className="bg-[#0b1630] text-slate-100">
                {l.label}
              </option>
            ))}
          </select>

          {/* AI Provider status */}
          <button
            type="button"
            onClick={onOpenProviderSettings}
            title="AI provayder sozlamalari"
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer",
              hasProvider
                ? "border-emerald-400/35 bg-emerald-500/12 text-emerald-200 hover:bg-emerald-500/20"
                : "border-amber-400/45 bg-amber-500/12 text-amber-200 hover:bg-amber-500/20"
            )}
          >
            <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">
              {hasProvider
                ? serverConfig?.activeProvider?.toUpperCase()
                : "AI ulash"}
            </span>
          </button>

          {/* Voice Settings */}
          <button
            type="button"
            onClick={onOpenVoiceSettings}
            aria-label="Ovoz sozlamalari"
            title="Ovoz sozlamalari"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-sky-400/25 bg-[#0b1630] text-slate-200 transition-colors hover:border-sky-400/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Mobile Tabs */}
      <nav
        aria-label="Mobil bo'limlar"
        className="flex items-center gap-1 overflow-x-auto border-t border-sky-400/12 px-3 py-2 md:hidden"
      >
        {NAV_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-current={active ? "page" : undefined}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer",
                active
                  ? "bg-sky-500/25 text-white border border-sky-400/40"
                  : "text-slate-300 border border-transparent hover:bg-sky-500/10"
              )}
            >
              {tab.icon}
              <span>{tab.labelUz}</span>
              {tab.id === "vocab" && vocabCount > 0 && (
                <span className="rounded-full bg-sky-500/25 px-1.5 text-[10px] text-sky-200">
                  {vocabCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
