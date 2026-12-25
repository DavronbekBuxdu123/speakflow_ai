"use client";

import { useState } from "react";
import {
  Clock,
  FileText,
  MessageSquare,
  Trash2,
  Play,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getModeById, LANGUAGE_META } from "@/lib/constants";
import { formatDuration, formatRelativeDateUz } from "@/lib/utils";
import type { LearningLanguage, TutorSession } from "@/types/tutor";

interface HistoryPanelProps {
  sessions: TutorSession[];
  activeLanguage: LearningLanguage;
  onOpenSession: (session: TutorSession) => void;
  onViewFeedback: (session: TutorSession) => void;
  onDeleteSession: (id: string) => void;
}

export function HistoryPanel({
  sessions,
  activeLanguage,
  onOpenSession,
  onViewFeedback,
  onDeleteSession,
}: HistoryPanelProps) {
  const [filter, setFilter] = useState<"all" | LearningLanguage>(activeLanguage);

  const visible =
    filter === "all" ? sessions : sessions.filter((s) => s.language === filter);

  return (
    <section className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-white">Suhbatlar tarixi</h1>
          <p className="text-xs text-slate-300">
            Barcha suhbatlar faqat brauzeringizda (IndexedDB) saqlanadi.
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
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                filter === tab.id
                  ? "bg-sky-500/25 text-white"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-sm font-medium text-slate-200">
            Hali saqlangan suhbatlar yo&apos;q
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Suhbat bo&apos;limiga o&apos;tib birinchi mashqingizni boshlang — u avtomatik shu yerda paydo bo&apos;ladi.
          </p>
        </Card>
      ) : (
        <div className="grid gap-3">
          {visible.map((session) => {
            const mode = getModeById(session.mode);
            const userCount = session.messages.filter((m) => m.role === "user").length;
            return (
              <Card
                key={session.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge>{LANGUAGE_META[session.language].flagCode}</Badge>
                    <Badge variant="muted">{session.level}</Badge>
                    <span className="text-sm font-semibold text-white">
                      {mode.labelUz}
                    </span>
                    {session.feedback && (
                      <Badge variant="success">Tahlil tayyor</Badge>
                    )}
                  </div>
                  <p className="truncate text-xs text-slate-200">
                    {session.topicSummary || mode.descriptionUz}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                    <span>{formatRelativeDateUz(session.startedAt)}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {formatDuration(session.durationSeconds)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="h-3 w-3" aria-hidden="true" />
                      {userCount} ta javobingiz
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onOpenSession(session)}
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ochish</span>
                  </Button>
                  {session.feedback && (
                    <Button
                      variant="subtle"
                      size="sm"
                      onClick={() => onViewFeedback(session)}
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Tahlil</span>
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="iconSm"
                    aria-label="Suhbatni o'chirish"
                    onClick={() => onDeleteSession(session.id)}
                    className="text-slate-400 hover:bg-rose-500/15 hover:text-rose-200"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
