"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getModeById } from "@/lib/constants";
import { createId } from "@/lib/utils";
import type {
  CefrLevel,
  ChatMessage,
  LearningLanguage,
  ProviderId,
  RoleplayModeId,
  SessionFeedback,
  TutorSession,
} from "@/types/tutor";

interface UseTutorSessionOptions {
  language: LearningLanguage;
  level: CefrLevel;
  mode: RoleplayModeId;
  provider: ProviderId | null;
  model: string | null;
  previousTopicSummary?: string;
  onSaveSession: (session: TutorSession) => Promise<void>;
  onUpdateTopicSummary: (language: LearningLanguage, summary: string) => void;
  onAssistantReplyComplete?: (text: string) => void;
}

export function useTutorSession({
  language,
  level,
  mode,
  provider,
  model,
  previousTopicSummary,
  onSaveSession,
  onUpdateTopicSummary,
  onAssistantReplyComplete,
}: UseTutorSessionOptions) {
  const [session, setSession] = useState<TutorSession | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isGeneratingFeedback, setIsGeneratingFeedback] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sessionRef = useRef<TutorSession | null>(null);
  const onReplyCompleteRef = useRef(onAssistantReplyComplete);

  useEffect(() => {
    sessionRef.current = session;
    onReplyCompleteRef.current = onAssistantReplyComplete;
  }, [session, onAssistantReplyComplete]);

  // Run lightweight 1s timer while a session is active and not ended
  useEffect(() => {
    if (session && !session.endedAt) {
      timerRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [session]);

  const abortGeneration = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setIsStreaming(false);
  }, []);

  const ensureSession = useCallback((): TutorSession => {
    const existing = sessionRef.current;
    if (
      existing &&
      !existing.endedAt &&
      existing.language === language &&
      existing.mode === mode
    ) {
      return existing;
    }
    const modeDef = getModeById(mode);
    const created: TutorSession = {
      id: createId("sess"),
      language,
      level,
      mode,
      topicSummary: `${modeDef.labelUz} (${level})`,
      startedAt: new Date().toISOString(),
      durationSeconds: 0,
      messages: [],
    };
    sessionRef.current = created;
    setSession(created);
    setElapsedSeconds(0);
    return created;
  }, [language, level, mode]);

  const streamCompletion = useCallback(
    async (
      targetSession: TutorSession,
      historyMessages: ChatMessage[],
      isStarter: boolean
    ) => {
      abortGeneration();
      const controller = new AbortController();
      abortRef.current = controller;
      setIsStreaming(true);
      setChatError(null);

      const assistantId = createId("msg");
      const assistantPlaceholder: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        createdAt: new Date().toISOString(),
      };

      let accumulated = "";
      let usedProviderLabel = "";

      const updateAssistantText = (text: string, interrupted = false) => {
        const updatedMessages = [
          ...historyMessages,
          { ...assistantPlaceholder, content: text, interrupted },
        ];
        const nextSession: TutorSession = {
          ...targetSession,
          messages: updatedMessages,
          durationSeconds: Math.max(targetSession.durationSeconds, elapsedSeconds),
          providerUsed: usedProviderLabel || targetSession.providerUsed,
        };
        sessionRef.current = nextSession;
        setSession(nextSession);
        return nextSession;
      };

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            language: targetSession.language,
            level: targetSession.level,
            mode: targetSession.mode,
            provider,
            model,
            previousTopicSummary,
            isStarter,
            messages: historyMessages.map((m) => ({
              role: m.role,
              content: m.content,
            })),
          }),
        });

        if (!response.ok) {
          const errBody = (await response.json().catch(() => ({}))) as {
            error?: string;
          };
          throw new Error(
            errBody.error ?? `AI javobida xatolik (HTTP ${response.status}).`
          );
        }

        if (!response.body) {
          throw new Error("Server oqimli javob qaytarmadi.");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() ?? "";

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line.startsWith("data:")) continue;
            const rawPayload = line.slice(5).trim();
            if (!rawPayload) continue;
            try {
              const event = JSON.parse(rawPayload) as {
                type: "meta" | "delta" | "done" | "error";
                text?: string;
                error?: string;
                providerLabel?: string;
                model?: string;
              };
              if (event.type === "meta") {
                usedProviderLabel = [event.providerLabel, event.model]
                  .filter(Boolean)
                  .join(" · ");
              } else if (event.type === "delta" && event.text) {
                accumulated += event.text;
                updateAssistantText(accumulated, false);
              } else if (event.type === "error") {
                throw new Error(event.error ?? "AI oqimi uzilib qoldi.");
              }
            } catch (parseOrStreamErr) {
              if (
                parseOrStreamErr instanceof Error &&
                !parseOrStreamErr.message.includes("JSON")
              ) {
                throw parseOrStreamErr;
              }
            }
          }
        }

        if (accumulated.trim()) {
          const finalSession = updateAssistantText(accumulated.trim(), false);
          await onSaveSession(finalSession);
          onReplyCompleteRef.current?.(accumulated.trim());
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          if (accumulated.trim()) {
            const partialSession = updateAssistantText(accumulated.trim(), true);
            await onSaveSession(partialSession);
          }
          return;
        }
        const message =
          err instanceof Error
            ? err.message
            : "AI provayderga ulanishda kutilmagan xato yuz berdi.";
        setChatError(message);
        // Keep user message saved even if AI failed
        const fallbackSession: TutorSession = {
          ...targetSession,
          messages: historyMessages,
          durationSeconds: Math.max(targetSession.durationSeconds, elapsedSeconds),
        };
        sessionRef.current = fallbackSession;
        setSession(fallbackSession);
        if (historyMessages.length > 0) {
          await onSaveSession(fallbackSession);
        }
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setIsStreaming(false);
      }
    },
    [abortGeneration, elapsedSeconds, model, onSaveSession, previousTopicSummary, provider]
  );

  const startConversation = useCallback(async () => {
    const active = ensureSession();
    if (active.messages.length > 0) return;
    await streamCompletion(active, [], true);
  }, [ensureSession, streamCompletion]);

  const sendUserMessage = useCallback(
    async (text: string, source: "voice" | "text" = "voice") => {
      const cleaned = text.trim();
      if (!cleaned) return;
      const active = ensureSession();
      const userMsg: ChatMessage = {
        id: createId("msg"),
        role: "user",
        content: cleaned,
        createdAt: new Date().toISOString(),
        source,
      };
      const updatedMessages = [...active.messages, userMsg];
      const topicHint =
        active.messages.filter((m) => m.role === "user").length === 0
          ? cleaned.slice(0, 90)
          : active.topicSummary;

      const updatedSession: TutorSession = {
        ...active,
        topicSummary: topicHint,
        messages: updatedMessages,
        durationSeconds: elapsedSeconds,
      };
      sessionRef.current = updatedSession;
      setSession(updatedSession);
      await onSaveSession(updatedSession);
      await streamCompletion(updatedSession, updatedMessages, false);
    },
    [elapsedSeconds, ensureSession, onSaveSession, streamCompletion]
  );

  const endSessionAndAnalyze = useCallback(async (): Promise<{
    session: TutorSession | null;
    feedback: SessionFeedback | null;
  }> => {
    abortGeneration();
    const active = sessionRef.current;
    if (!active || active.messages.length === 0) {
      setSession(null);
      sessionRef.current = null;
      setElapsedSeconds(0);
      return { session: null, feedback: null };
    }

    const ended: TutorSession = {
      ...active,
      endedAt: new Date().toISOString(),
      durationSeconds: Math.max(active.durationSeconds, elapsedSeconds),
    };
    sessionRef.current = ended;
    setSession(ended);
    await onSaveSession(ended);

    const hasUserTurn = ended.messages.some((m) => m.role === "user");
    if (!hasUserTurn) {
      return { session: ended, feedback: null };
    }

    setIsGeneratingFeedback(true);
    setFeedbackError(null);
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language: ended.language,
          level: ended.level,
          mode: ended.mode,
          provider,
          model,
          messages: ended.messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        feedback?: SessionFeedback;
        error?: string;
      };
      if (!response.ok || !data.feedback) {
        throw new Error(data.error ?? "Tahlil yaratishda xato yuz berdi.");
      }

      const withFeedback: TutorSession = {
        ...ended,
        feedback: data.feedback,
      };
      sessionRef.current = withFeedback;
      setSession(withFeedback);
      await onSaveSession(withFeedback);
      onUpdateTopicSummary(
        ended.language,
        `${getModeById(ended.mode).labelUz}: ${data.feedback.overallSummaryUz.slice(0, 220)}`
      );
      return { session: withFeedback, feedback: data.feedback };
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Tahlil olishda xato yuz berdi.";
      setFeedbackError(msg);
      return { session: ended, feedback: null };
    } finally {
      setIsGeneratingFeedback(false);
    }
  }, [abortGeneration, elapsedSeconds, model, onSaveSession, onUpdateTopicSummary, provider]);

  const resetSession = useCallback(() => {
    abortGeneration();
    sessionRef.current = null;
    setSession(null);
    setElapsedSeconds(0);
    setChatError(null);
    setFeedbackError(null);
  }, [abortGeneration]);

  const loadExistingSession = useCallback((existing: TutorSession) => {
    abortGeneration();
    sessionRef.current = existing;
    setSession(existing);
    setElapsedSeconds(existing.durationSeconds ?? 0);
    setChatError(null);
    setFeedbackError(null);
  }, [abortGeneration]);

  const clearChatError = useCallback(() => setChatError(null), []);

  const lastAssistantMessage = (() => {
    const msgs = session?.messages ?? [];
    for (let i = msgs.length - 1; i >= 0; i -= 1) {
      if (msgs[i].role === "assistant" && msgs[i].content.trim()) {
        return msgs[i];
      }
    }
    return null;
  })();

  return {
    session,
    elapsedSeconds,
    isStreaming,
    chatError,
    isGeneratingFeedback,
    feedbackError,
    lastAssistantMessage,
    startConversation,
    sendUserMessage,
    endSessionAndAnalyze,
    abortGeneration,
    resetSession,
    loadExistingSession,
    clearChatError,
  };
}
