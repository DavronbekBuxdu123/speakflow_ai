"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Circle,
  Plus,
  Search,
  Trash2,
  Volume2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LANGUAGE_META } from "@/lib/constants";
import type { LearningLanguage, VocabularyItem } from "@/types/tutor";

interface VocabularyPanelProps {
  items: VocabularyItem[];
  activeLanguage: LearningLanguage;
  onAdd: (item: {
    language: LearningLanguage;
    term: string;
    translationUz: string;
    example: string;
  }) => Promise<boolean>;
  onToggleMastered: (id: string) => void;
  onDelete: (id: string) => void;
  onSpeakTerm: (text: string, language: LearningLanguage) => void;
}

export function VocabularyPanel({
  items,
  activeLanguage,
  onAdd,
  onToggleMastered,
  onDelete,
  onSpeakTerm,
}: VocabularyPanelProps) {
  const [filterLang, setFilterLang] = useState<"all" | LearningLanguage>(activeLanguage);
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [translationUz, setTranslationUz] = useState("");
  const [example, setExample] = useState("");

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!term.trim()) return;
    const lang: LearningLanguage = filterLang === "all" ? activeLanguage : filterLang;
    await onAdd({
      language: lang,
      term: term.trim(),
      translationUz: translationUz.trim() || "—",
      example: example.trim(),
    });
    setTerm("");
    setTranslationUz("");
    setExample("");
  };

  const visible = items.filter((item) => {
    if (filterLang !== "all" && item.language !== filterLang) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      item.term.toLowerCase().includes(q) ||
      item.translationUz.toLowerCase().includes(q) ||
      item.example.toLowerCase().includes(q)
    );
  });

  return (
    <section className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-white">Shaxsiy lug&apos;at</h1>
          <p className="text-xs text-slate-300">
            Suhbatlardan saqlangan so&apos;z va iboralarni takrorlang va talaffuzini tinglang.
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-sky-400/20 bg-[#0b1630] p-1">
          {(
            [
              { id: "all", label: "Barchasi" },
              { id: "en", label: "Ingliz" },
              { id: "ru", label: "Rus" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterLang(tab.id)}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                filterLang === tab.id
                  ? "bg-sky-500/25 text-white"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Add new word form */}
      <Card className="p-4">
        <form onSubmit={handleAdd} className="grid gap-2.5 sm:grid-cols-[1.2fr_1.1fr_1.4fr_auto]">
          <input
            type="text"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="So'z yoki ibora..."
            className="h-10 rounded-xl border border-sky-400/25 bg-[#081229] px-3 text-xs text-slate-100 placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
          />
          <input
            type="text"
            value={translationUz}
            onChange={(e) => setTranslationUz(e.target.value)}
            placeholder="O'zbekcha tarjimasi..."
            className="h-10 rounded-xl border border-sky-400/25 bg-[#081229] px-3 text-xs text-slate-100 placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
          />
          <input
            type="text"
            value={example}
            onChange={(e) => setExample(e.target.value)}
            placeholder="Misol gap (ixtiyoriy)..."
            className="h-10 rounded-xl border border-sky-400/25 bg-[#081229] px-3 text-xs text-slate-100 placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
          />
          <Button type="submit" disabled={!term.trim()} className="h-10">
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Qo&apos;shish</span>
          </Button>
        </form>
      </Card>

      {/* Search */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Lug'atdan qidirish..."
          className="h-10 w-full rounded-xl border border-sky-400/20 bg-[#0b1630] pl-10 pr-4 text-xs text-slate-100 placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
        />
      </div>

      {visible.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-sm font-medium text-slate-200">
            Lug&apos;at hozircha bo&apos;sh
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Suhbat xabarlaridan yoki yakuniy tahlildan yangi iboralarni saqlang, yoki yuqoridan qo&apos;shing.
          </p>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {visible.map((item) => (
            <Card key={item.id} className="flex flex-col justify-between gap-3 p-4">
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-white">{item.term}</span>
                    <Badge variant={item.mastered ? "success" : "muted"}>
                      {LANGUAGE_META[item.language].flagCode}
                    </Badge>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSpeakTerm(item.term, item.language)}
                    aria-label={`${item.term} so'zini tinglash`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-400/20 bg-sky-500/10 text-sky-200 hover:bg-sky-500/20 cursor-pointer"
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <p className="text-xs font-medium text-sky-200">{item.translationUz}</p>
                {item.example && (
                  <p className="text-xs italic leading-relaxed text-slate-400">
                    {item.example}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-sky-400/12 pt-2.5">
                <button
                  type="button"
                  onClick={() => onToggleMastered(item.id)}
                  className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    item.mastered
                      ? "text-emerald-300 hover:text-emerald-200"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {item.mastered ? (
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Circle className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{item.mastered ? "Yodlangan" : "O'rganilmoqda"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(item.id)}
                  aria-label="O'chirish"
                  className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-500/15 hover:text-rose-200 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
