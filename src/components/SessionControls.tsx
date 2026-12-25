"use client";

import React, { useState } from "react";
import {
  Keyboard,
  Mic,
  MicOff,
  PhoneOff,
  Repeat,
  RotateCcw,
  Send,
  Square,
  Globe,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SessionControlsProps {
  isListening: boolean;
  isSpeaking: boolean;
  isStreaming: boolean;
  hasMessages: boolean;
  hasLastAssistant: boolean;
  sttSupported: boolean;
  conversationMode: boolean;
  showTextInput: boolean;
  isGeneratingFeedback: boolean;
  liveDraft: string;
  placeholder: string;
  onToggleMic: () => void;
  onStopAll: () => void;
  onReplayLast: () => void;
  onToggleConversationMode: () => void;
  onToggleTextInput: () => void;
  onSubmitText: (text: string) => void;
  onSubmitDraftNow: () => void;
  onEndSession: () => void;
}

export function SessionControls({
  isListening,
  isSpeaking,
  isStreaming,
  hasMessages,
  hasLastAssistant,
  sttSupported,
  conversationMode,
  showTextInput,
  isGeneratingFeedback,
  liveDraft,
  placeholder,
  onToggleMic,
  onStopAll,
  onReplayLast,
  onToggleConversationMode,
  onToggleTextInput,
  onSubmitText,
  onSubmitDraftNow,
  onEndSession,
}: SessionControlsProps) {
  const [textValue, setTextValue] = useState("");

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = textValue.trim();
    if (!cleaned || isStreaming) return;
    onSubmitText(cleaned);
    setTextValue("");
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Primary action bar */}
      <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
        {/* Conversation mode toggle */}
        <Button
          variant={conversationMode ? "subtle" : "secondary"}
          size="icon"
          onClick={onToggleConversationMode}
          aria-pressed={conversationMode}
          title={
            conversationMode
              ? "Avto-dialog yoqilgan (AI gapirib bo'lgach yana tinglaydi)"
              : "Avto-dialog o'chirilgan (qo'lda bosib gapirish)"
          }
          aria-label="Avto-dialog rejimi"
          className={cn(
            conversationMode && "border-sky-300/50 text-sky-100"
          )}
        >
          <Repeat className="h-4 w-4" aria-hidden="true" />
        </Button>

        {/* Replay last AI message */}
        <Button
          variant="secondary"
          size="icon"
          onClick={onReplayLast}
          disabled={!hasLastAssistant || isStreaming}
          title="Oxirgi AI javobini qayta tinglash"
          aria-label="Oxirgi javobni qayta tinglash"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
        </Button>

        {/* Main Mic / Stop button */}
        {isSpeaking || isStreaming ? (
          <Button
            variant="secondary"
            size="iconLg"
            onClick={onStopAll}
            title="AI javobini to'xtatish"
            aria-label="AI javobini to'xtatish"
            className="border-amber-400/50 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30"
          >
            <Square className="h-5 w-5 fill-current" aria-hidden="true" />
          </Button>
        ) : (
          <Button
            variant={isListening ? "default" : "default"}
            size="iconLg"
            onClick={onToggleMic}
            disabled={!sttSupported}
            aria-pressed={isListening}
            title={
              !sttSupported
                ? "Brauzer ovozni aniqlashni qo'llab-quvvatlamaydi"
                : isListening
                ? "Mikrofonni to'xtatish"
                : "Gapirishni boshlash"
            }
            aria-label={isListening ? "Mikrofonni o'chirish" : "Mikrofonni yoqish"}
            className={cn(
              isListening &&
                "from-cyan-400 to-blue-600 ring-4 ring-cyan-400/35 shadow-[0_0_32px_rgba(34,211,238,0.55)]"
            )}
          >
            {isListening ? (
              <MicOff className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Mic className="h-6 w-6" aria-hidden="true" />
            )}
          </Button>
        )}

        {/* Quick send draft while listening */}
        {isListening && liveDraft.length > 0 && (
          <Button
            variant="subtle"
            size="sm"
            onClick={onSubmitDraftNow}
            title="Hozirgi nutqni darhol yuborish"
            className="h-10 rounded-xl border-cyan-300/45 bg-cyan-500/18 text-cyan-100"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Yuborish</span>
          </Button>
        )}

        {/* Typed fallback toggle */}
        <Button
          variant={showTextInput ? "subtle" : "secondary"}
          size="icon"
          onClick={onToggleTextInput}
          aria-pressed={showTextInput}
          title="Yozma xabar kiritish"
          aria-label="Yozma kiritishni ko'rsatish"
        >
          <Keyboard className="h-4 w-4" aria-hidden="true" />
        </Button>

        {/* End session & get structured feedback */}
        <Button
          variant="danger"
          size="icon"
          onClick={onEndSession}
          disabled={!hasMessages || isGeneratingFeedback}
          title="Suhbatni yakunlash va tahlil olish"
          aria-label="Suhbatni yakunlash va tahlil olish"
        >
          <PhoneOff className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>

      {/* Live draft preview pill */}
      {isListening && liveDraft && (
        <div className="mx-auto max-w-lg rounded-2xl border border-cyan-400/30 bg-cyan-500/10 px-4 py-2 text-center text-xs text-cyan-100">
          <span className="font-medium text-cyan-300">Eshitilmoqda: </span>
          <span>{liveDraft}</span>
        </div>
      )}

      {/* Typed text fallback */}
      {(showTextInput || !sttSupported) && (
        <form onSubmit={handleFormSubmit} className="flex items-center gap-2">
          <label htmlFor="typed-message-input" className="sr-only">
            Xabar yozing
          </label>
          <input
            id="typed-message-input"
            type="text"
            value={textValue}
            onChange={(e) => setTextValue(e.target.value)}
            placeholder={placeholder}
            maxLength={1500}
            className="h-11 min-w-0 flex-1 rounded-2xl border border-sky-400/25 bg-[#09142b] px-4 text-sm text-slate-100 placeholder:text-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/40"
          />
          <Button
            type="submit"
            size="default"
            disabled={!textValue.trim() || isStreaming}
            className="h-11 rounded-2xl px-4"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Yuborish</span>
          </Button>
        </form>
      )}

      {/* Honest STT internet disclosure */}
      <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-400">
        <Globe className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>
          Brauzer ovozni aniqlash (STT) internet va brauzer xizmatiga tayanishi mumkin (Chrome/Edge tavsiya etiladi). Ovoz yozib olinmaydi.
        </span>
      </p>
    </div>
  );
}
