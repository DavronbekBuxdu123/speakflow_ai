"use client";

import { useState } from "react";
import {
  BookmarkPlus,
  CheckCircle2,
  Info,
  Loader2,
  Sparkles,
  Target,
  ArrowRight,
  AlertTriangle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { SessionFeedback, SuggestedVocab } from "@/types/tutor";

interface SessionFeedbackDialogProps {
  open: boolean;
  onClose: () => void;
  feedback: SessionFeedback | null;
  isLoading: boolean;
  error: string | null;
  onSaveAllVocab: (items: SuggestedVocab[]) => Promise<number>;
  onStartNewSession: () => void;
}

export function SessionFeedbackDialog({
  open,
  onClose,
  feedback,
  isLoading,
  error,
  onSaveAllVocab,
  onStartNewSession,
}: SessionFeedbackDialogProps) {
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const handleSaveAll = async () => {
    if (!feedback?.vocabulary.length) return;
    const count = await onSaveAllVocab(feedback.vocabulary);
    setSavedNotice(
      count > 0
        ? `${count} ta yangi ibora lug'atga qo'shildi!`
        : "Barcha iboralar allaqachon lug'atda bor."
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Suhbat yakuniy tahlili"
      description="Transkript asosida tuzilgan xatolar, tabiiy muqobillar, lug'at va keyingi maqsadlar."
      maxWidthClass="max-w-2xl"
    >
      {isLoading ? (
        <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-sky-400" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-100">
            Suhbatingiz tahlil qilinmoqda...
          </p>
          <p className="text-xs text-slate-400">
            O&apos;zbek tilida real xatolar va tavsiyalar tayyorlanmoqda.
          </p>
        </div>
      ) : error ? (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-400/40 bg-amber-500/12 p-4 text-xs text-amber-100">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Tahlil yaratib bo&apos;lmadi</p>
              <p className="mt-1 leading-relaxed">{error}</p>
              <p className="mt-2 text-amber-200/80">
                Suhbatingiz tarix bo&apos;limida xavfsiz saqlandi.
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>
              Yopish
            </Button>
            <Button onClick={onStartNewSession}>Yangi suhbat</Button>
          </div>
        </div>
      ) : !feedback ? (
        <div className="space-y-4 py-6 text-center">
          <p className="text-sm text-slate-200">
            Suhbat saqlandi. Tahlil olish uchun kamida bitta o&apos;zingiz yuborgan xabar bo&apos;lishi kerak.
          </p>
          <Button onClick={onStartNewSession}>Yangi suhbat boshlash</Button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Transcript-only honesty notice */}
          <div className="flex items-start gap-2.5 rounded-2xl border border-sky-400/25 bg-sky-500/10 p-3.5 text-xs leading-relaxed text-sky-100">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" aria-hidden="true" />
            <span>{feedback.transcriptOnlyNoticeUz}</span>
          </div>

          {/* Summary */}
          <div className="space-y-2 rounded-2xl border border-sky-400/18 bg-[#081229] p-4">
            <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Umumiy xulosa</span>
            </h2>
            <p className="text-sm leading-relaxed text-slate-100">
              {feedback.overallSummaryUz}
            </p>
            <p className="text-xs leading-relaxed text-slate-300">
              {feedback.fluencyNoteUz}
            </p>
            {feedback.strengthsUz.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {feedback.strengthsUz.map((s, i) => (
                  <Badge key={i} variant="success">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    <span>{s}</span>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Mistakes */}
          <div className="space-y-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Real xatolar va tuzatishlar ({feedback.mistakes.length})
            </h2>
            {feedback.mistakes.length === 0 ? (
              <p className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-3 text-xs text-emerald-100">
                Ushbu suhbat matnida sezilarli grammatik xato aniqlanmadi. Ajoyib!
              </p>
            ) : (
              <div className="space-y-2">
                {feedback.mistakes.map((m, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-sky-400/18 bg-[#081229] p-3.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-rose-500/15 px-2 py-0.5 text-rose-200 line-through">
                        {m.original}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <span className="rounded-lg bg-emerald-500/15 px-2 py-0.5 font-medium text-emerald-200">
                        {m.corrected}
                      </span>
                    </div>
                    <p className="mt-2 leading-relaxed text-slate-300">{m.explanationUz}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Natural alternatives */}
          {feedback.naturalAlternatives.length > 0 && (
            <div className="space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Tabiiyroq muqobil iboralar
              </h2>
              <div className="space-y-2">
                {feedback.naturalAlternatives.map((alt, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-sky-400/18 bg-[#081229] p-3.5 text-xs"
                  >
                    <p className="text-slate-400">Oddiy: &ldquo;{alt.basic}&rdquo;</p>
                    <p className="mt-1 font-medium text-sky-200">
                      Tabiiy: &ldquo;{alt.natural}&rdquo;
                    </p>
                    <p className="mt-1 text-slate-300">{alt.contextUz}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Vocabulary */}
          {feedback.vocabulary.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Foydali so&apos;z va iboralar ({feedback.vocabulary.length})
                </h2>
                <Button variant="subtle" size="sm" onClick={() => void handleSaveAll()}>
                  <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Barchasini lug&apos;atga saqlash</span>
                </Button>
              </div>
              {savedNotice && (
                <p className="text-xs text-emerald-300">{savedNotice}</p>
              )}
              <div className="grid gap-2 sm:grid-cols-2">
                {feedback.vocabulary.map((v, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-sky-400/18 bg-[#081229] p-3 text-xs"
                  >
                    <div className="font-semibold text-white">{v.term}</div>
                    <div className="text-sky-200">{v.translationUz}</div>
                    <p className="mt-1 italic text-slate-400">{v.example}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Next goals */}
          {feedback.nextGoalsUz.length > 0 && (
            <div className="space-y-2 rounded-2xl border border-sky-400/18 bg-[#081229] p-4">
              <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-300">
                <Target className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Keyingi mashq maqsadlari</span>
              </h2>
              <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed text-slate-200">
                {feedback.nextGoalsUz.map((g, idx) => (
                  <li key={idx}>{g}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-sky-400/15 pt-4">
            <Button variant="secondary" onClick={onClose}>
              Yopish
            </Button>
            <Button onClick={onStartNewSession}>Yangi suhbat boshlash</Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
