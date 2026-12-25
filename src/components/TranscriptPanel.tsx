"use client";

import { useEffect, useRef, useState } from "react";
import {
  BookmarkPlus,
  Check,
  Copy,
  MessageCircle,
  Play,
  Sparkles,
  Volume2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { getModeById, LANGUAGE_META } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type {
  ChatMessage,
  LearningLanguage,
  RoleplayModeId,
} from "@/types/tutor";

interface TranscriptPanelProps {
  messages: ChatMessage[];
  language: LearningLanguage;
  mode: RoleplayModeId;
  isStreaming: boolean;
  onReplayMessage: (text: string) => void;
  onStartConversation: () => void;
  onSaveVocabQuick: (term: string, translationUz: string, example: string) => Promise<boolean>;
  canStartAI: boolean;
  onOpenProviderSettings: () => void;
}

export function TranscriptPanel({
  messages,
  language,
  mode,
  isStreaming,
  onReplayMessage,
  onStartConversation,
  onSaveVocabQuick,
  canStartAI,
  onOpenProviderSettings,
}: TranscriptPanelProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [vocabDraftId, setVocabDraftId] = useState<string | null>(null);
  const [vocabTerm, setVocabTerm] = useState("");
  const [vocabTranslation, setVocabTranslation] = useState("");
  const [vocabSavedMsg, setVocabSavedMsg] = useState<string | null>(null);

  const lastMessageContent = messages[messages.length - 1]?.content ?? "";

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length, isStreaming, lastMessageContent]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleSaveVocab = async (msg: ChatMessage) => {
    if (!vocabTerm.trim()) return;
    const ok = await onSaveVocabQuick(
      vocabTerm.trim(),
      vocabTranslation.trim() || "—",
      msg.content.slice(0, 180)
    );
    setVocabSavedMsg(ok ? "Lug'atga saqlandi!" : "Bu ibora allaqachon bor.");
    setVocabTerm("");
    setVocabTranslation("");
    setTimeout(() => {
      setVocabSavedMsg(null);
      setVocabDraftId(null);
    }, 1200);
  };

  const modeDef = getModeById(mode);

  return (
    <section
      aria-label="Jonli transkript"
      className="flex h-full min-h-[340px] flex-col rounded-3xl border border-sky-400/20 bg-[#0b1630]/75 backdrop-blur-md lg:max-h-[calc(100dvh-165px)]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-sky-400/15 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <MessageCircle className="h-4 w-4 text-sky-300" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-white">Jonli suhbat matni</h2>
        </div>
        <span className="text-[11px] font-medium text-slate-300">
          {LANGUAGE_META[language].nativeName} · {modeDef.shortLabelUz}
        </span>
      </div>

      {/* Messages area */}
      <div
        ref={scrollRef}
        className="sf-scroll flex flex-1 flex-col gap-3.5 overflow-y-auto px-4 py-4 sm:px-5"
      >
        {messages.length === 0 ? (
          <div className="my-auto flex flex-col items-center gap-3 py-8 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-400/25 bg-sky-500/12 text-sky-300">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="max-w-xs space-y-1">
              <p className="text-sm font-medium text-slate-100">
                {modeDef.labelUz} rejimida suhbatga tayyormiz
              </p>
              <p className="text-xs leading-relaxed text-slate-300">
                {modeDef.descriptionUz}. AI ustoz birinchi bo&apos;lib boshlashi yoki siz mikrofonga gapirishingiz mumkin.
              </p>
            </div>
            {canStartAI ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={onStartConversation}
                disabled={isStreaming}
                className="mt-1"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>AI ustoz suhbatni boshlasin</span>
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={onOpenProviderSettings}
                className="mt-1 border-amber-400/45 text-amber-200 hover:bg-amber-500/15"
              >
                <span>Bepul AI kalitini ulash bo&apos;yicha qo&apos;llanma</span>
              </Button>
            )}
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === "user";
            const isDraftOpen = vocabDraftId === msg.id;

            return (
              <article
                key={msg.id}
                className={cn(
                  "flex flex-col gap-1.5",
                  isUser ? "items-end" : "items-start"
                )}
              >
                <span className="px-1 text-[11px] font-medium text-slate-400">
                  {isUser
                    ? `Siz${msg.source === "text" ? " · yozma" : ""}`
                    : "SpeakFlow AI"}
                  {msg.interrupted && (
                    <span className="ml-1.5 text-amber-300">(to&apos;xtatildi)</span>
                  )}
                </span>

                <div
                  className={cn(
                    "max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[85%]",
                    isUser
                      ? "rounded-tr-md bg-gradient-to-br from-blue-600 to-sky-600 text-white shadow-[0_8px_20px_-10px_rgba(37,99,235,0.8)]"
                      : "rounded-tl-md border border-sky-400/20 bg-[#102042] text-slate-100"
                  )}
                >
                  {msg.content || (
                    <span className="text-slate-300">Javob yozilmoqda...</span>
                  )}
                </div>

                {/* Quick actions for AI turns */}
                {!isUser && msg.content.trim() && (
                  <div className="flex flex-wrap items-center gap-1 px-1">
                    <button
                      type="button"
                      onClick={() => onReplayMessage(msg.content)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-slate-300 transition-colors hover:bg-sky-500/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer"
                    >
                      <Volume2 className="h-3 w-3" aria-hidden="true" />
                      <span>Tinglash</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopy(msg.id, msg.content)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-slate-300 transition-colors hover:bg-sky-500/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-300" aria-hidden="true" />
                          <span className="text-emerald-200">Nusxalandi</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          <span>Nusxa</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setVocabDraftId(isDraftOpen ? null : msg.id);
                        setVocabSavedMsg(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-slate-300 transition-colors hover:bg-sky-500/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer"
                    >
                      <BookmarkPlus className="h-3 w-3" aria-hidden="true" />
                      <span>Lug&apos;atga</span>
                    </button>
                  </div>
                )}

                {/* Compact inline save-to-vocabulary drawer */}
                {isDraftOpen && (
                  <div className="mt-1 flex w-full max-w-sm flex-col gap-2 rounded-2xl border border-sky-400/25 bg-[#0a1630] p-3">
                    <input
                      type="text"
                      value={vocabTerm}
                      onChange={(e) => setVocabTerm(e.target.value)}
                      placeholder="So'z yoki ibora"
                      className="h-8 rounded-lg border border-sky-400/25 bg-[#071024] px-2.5 text-xs text-slate-100 placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={vocabTranslation}
                      onChange={(e) => setVocabTranslation(e.target.value)}
                      placeholder="O'zbekcha ma'nosi"
                      className="h-8 rounded-lg border border-sky-400/25 bg-[#071024] px-2.5 text-xs text-slate-100 placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-emerald-300">{vocabSavedMsg}</span>
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setVocabDraftId(null)}
                        >
                          Yopish
                        </Button>
                        <Button
                          variant="default"
                          size="sm"
                          disabled={!vocabTerm.trim()}
                          onClick={() => void handleSaveVocab(msg)}
                        >
                          Saqlash
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
