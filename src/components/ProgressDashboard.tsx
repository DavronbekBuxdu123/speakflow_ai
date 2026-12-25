"use client";

import { useState } from "react";
import {
  BookOpen,
  Clock,
  Flame,
  MessageSquare,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LANGUAGE_META } from "@/lib/constants";
import { formatDuration, formatRelativeDateUz } from "@/lib/utils";
import type {
  CefrLevel,
  ComputedLanguageStats,
  LearningLanguage,
} from "@/types/tutor";

interface ProgressDashboardProps {
  stats: Record<LearningLanguage, ComputedLanguageStats>;
  levels: Record<LearningLanguage, CefrLevel>;
  onClearAllData: () => void;
}

function LanguageSummaryCard({
  data,
  level,
}: {
  data: ComputedLanguageStats;
  level: CefrLevel;
}) {
  const meta = LANGUAGE_META[data.language];
  const minutes = Math.round(data.totalSeconds / 60);
  const masteryPct =
    data.savedVocabCount > 0
      ? Math.round((data.masteredVocabCount / data.savedVocabCount) * 100)
      : 0;

  return (
    <Card className="space-y-4 p-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-white">
            {meta.nameUz} ({meta.nativeName})
          </h2>
          <p className="text-xs text-slate-400">
            {data.lastSessionAt
              ? `Oxirgi mashq: ${formatRelativeDateUz(data.lastSessionAt)}`
              : "Hali mashq boshlanmagan"}
          </p>
        </div>
        <Badge>{level}</Badge>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-sky-400/15 bg-[#081229] p-3">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Clock className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            <span>Umumiy vaqt</span>
          </div>
          <div className="mt-1 text-lg font-semibold text-white">
            {minutes >= 1 ? `${minutes} daq` : formatDuration(data.totalSeconds)}
          </div>
        </div>
        <div className="rounded-2xl border border-sky-400/15 bg-[#081229] p-3">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Flame className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            <span>Kunlik seriya</span>
          </div>
          <div className="mt-1 text-lg font-semibold text-white">
            {data.streakDays} kun
          </div>
        </div>
        <div className="rounded-2xl border border-sky-400/15 bg-[#081229] p-3">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <MessageSquare className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            <span>Sizning so&apos;zlaringiz</span>
          </div>
          <div className="mt-1 text-lg font-semibold text-white">
            {data.totalUserWords}
          </div>
          <div className="text-[10px] text-slate-400">
            {data.totalUserMessages} ta javob · {data.totalSessions} ta suhbat
          </div>
        </div>
        <div className="rounded-2xl border border-sky-400/15 bg-[#081229] p-3">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <BookOpen className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
            <span>Lug&apos;at</span>
          </div>
          <div className="mt-1 text-lg font-semibold text-white">
            {data.masteredVocabCount}/{data.savedVocabCount}
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all"
              style={{ width: `${masteryPct}%` }}
            />
          </div>
        </div>
      </div>
    </Card>
  );
}

export function ProgressDashboard({
  stats,
  levels,
  onClearAllData,
}: ProgressDashboardProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  const totalSessions = stats.en.totalSessions + stats.ru.totalSessions;
  const totalSeconds = stats.en.totalSeconds + stats.ru.totalSeconds;
  const totalWords = stats.en.totalUserWords + stats.ru.totalUserWords;
  const totalVocab = stats.en.savedVocabCount + stats.ru.savedVocabCount;

  return (
    <section className="mx-auto max-w-5xl space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-white">Shaxsiy natijalar</h1>
        <p className="text-xs text-slate-300">
          Barcha ko&apos;rsatkichlar faqat real saqlangan suhbatlaringiz asosida hisoblanadi.
        </p>
      </div>

      {/* Overall totals */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="p-4">
          <p className="text-[11px] text-slate-400">Jami suhbatlar</p>
          <p className="mt-1 text-2xl font-bold text-white">{totalSessions}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] text-slate-400">Jami mashq vaqti</p>
          <p className="mt-1 text-2xl font-bold text-white">
            {formatDuration(totalSeconds)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] text-slate-400">Aytilgan so&apos;zlar</p>
          <p className="mt-1 text-2xl font-bold text-white">{totalWords}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] text-slate-400">Saqlangan lug&apos;at</p>
          <p className="mt-1 text-2xl font-bold text-white">{totalVocab}</p>
        </Card>
      </div>

      {/* Separate EN / RU progress cards */}
      <div className="grid gap-4 md:grid-cols-2">
        <LanguageSummaryCard data={stats.en} level={levels.en} />
        <LanguageSummaryCard data={stats.ru} level={levels.ru} />
      </div>

      {/* Local storage management */}
      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <p className="text-xs font-semibold text-white">Lokal ma&apos;lumotlar</p>
          <p className="text-[11px] text-slate-400">
            Progress va suhbatlar qurilmangizda saqlanadi (IndexedDB). Keyinchalik PostgreSQL ga ulash uchun adapter tayyor.
          </p>
        </div>
        {confirmClear ? (
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setConfirmClear(false)}>
              Bekor qilish
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                onClearAllData();
                setConfirmClear(false);
              }}
            >
              Tasdiqlash
            </Button>
          </div>
        ) : (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setConfirmClear(true)}
            className="border-rose-400/35 text-rose-200 hover:bg-rose-500/15"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Barchasini tozalash</span>
          </Button>
        )}
      </Card>
    </section>
  );
}
