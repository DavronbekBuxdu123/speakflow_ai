"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, RefreshCw, Sparkles, X } from "lucide-react";
import { HeaderBar, type AppTab } from "@/components/HeaderBar";
import { HistoryPanel } from "@/components/HistoryPanel";
import { ModeSelector } from "@/components/ModeSelector";
import { ProgressDashboard } from "@/components/ProgressDashboard";
import { ProviderSettingsDialog } from "@/components/ProviderSettingsDialog";
import { SessionControls } from "@/components/SessionControls";
import { SessionFeedbackDialog } from "@/components/SessionFeedbackDialog";
import { TranscriptPanel } from "@/components/TranscriptPanel";
import { Button } from "@/components/ui/button";
import { VoiceOrb } from "@/components/VoiceOrb";
import { VoiceSettingsDialog } from "@/components/VoiceSettingsDialog";
import { VocabularyPanel } from "@/components/VocabularyPanel";
import { useLocalProgress } from "@/hooks/useLocalProgress";
import { useTutorSession } from "@/hooks/useTutorSession";
import { useVoiceEngine } from "@/hooks/useVoiceEngine";
import { getModeById, getModesForLanguage, LANGUAGE_META } from "@/lib/constants";
import { pickBestVoice } from "@/lib/voice/voice-ranker";
import type {
  LearningLanguage,
  RoleplayModeId,
  ServerConfigResponse,
  SessionFeedback,
  TutorSession,
  VoiceEngineState,
} from "@/types/tutor";

export function SpeakFlowApp() {
  const {
    hydrated,
    preferences,
    sessions,
    vocabulary,
    stats,
    setActiveLanguage,
    setLanguageLevel,
    setLanguageMode,
    updateVoiceSettings,
    setProviderSelection,
    setLastTopicSummary,
    toggleTextInput,
    toggleReduceVisualMotion,
    saveSession,
    deleteSession,
    addVocabulary,
    addSuggestedVocabBatch,
    toggleVocabMastered,
    deleteVocabulary,
    clearAllData,
  } = useLocalProgress();

  const [activeTab, setActiveTab] = useState<AppTab>("studio");
  const [serverConfig, setServerConfig] = useState<ServerConfigResponse | null>(null);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [providerModalOpen, setProviderModalOpen] = useState(false);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [inspectedFeedback, setInspectedFeedback] = useState<SessionFeedback | null>(null);
  const [inspectedSessionId, setInspectedSessionId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const activeLanguage = preferences.activeLanguage;
  const activeProfile = preferences.profiles[activeLanguage];
  const activeLevel = activeProfile.level;
  const availableModes = getModesForLanguage(activeLanguage);
  const activeMode: RoleplayModeId = availableModes.some(
    (m) => m.id === activeProfile.lastMode
  )
    ? activeProfile.lastMode
    : availableModes[0].id;
  const activeVoiceSettings = activeProfile.voiceSettings;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 2600);
  }, []);

  const refreshServerConfig = useCallback(async () => {
    try {
      const res = await fetch("/api/config", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as ServerConfigResponse;
      setServerConfig(data);
    } catch {
      // Keep previous config gracefully
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/config", { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<ServerConfigResponse>) : null))
      .then((data) => {
        if (active && data) setServerConfig(data);
      })
      .catch(() => {
        // Ignore transient network errors on initial load
      });
    return () => {
      active = false;
    };
  }, []);

  // Bridge voice engine callback into tutor session cleanly
  const sendRef = useRef<(text: string, source?: "voice" | "text") => Promise<void>>(
    async () => {}
  );

  const voice = useVoiceEngine({
    language: activeLanguage,
    settings: activeVoiceSettings,
    onFinalTranscript: (transcript) => {
      void sendRef.current(transcript, "voice");
    },
    disabled: false,
  });

  const handleAssistantReplyComplete = useCallback(
    (text: string) => {
      if (activeVoiceSettings.autoSpeakReplies && voice.ttsSupported) {
        voice.speak(text, {
          resumeListeningAfter:
            activeVoiceSettings.conversationMode &&
            activeVoiceSettings.autoListenAfterReply,
        });
      }
    },
    [
      activeVoiceSettings.autoListenAfterReply,
      activeVoiceSettings.autoSpeakReplies,
      activeVoiceSettings.conversationMode,
      voice,
    ]
  );

  const tutor = useTutorSession({
    language: activeLanguage,
    level: activeLevel,
    mode: activeMode,
    provider: preferences.selectedProvider,
    model: preferences.selectedModel,
    previousTopicSummary: activeProfile.lastTopicSummary,
    onSaveSession: saveSession,
    onUpdateTopicSummary: setLastTopicSummary,
    onAssistantReplyComplete: handleAssistantReplyComplete,
  });

  useEffect(() => {
    sendRef.current = tutor.sendUserMessage;
  }, [tutor.sendUserMessage]);

  // Compute orb visual state
  const orbState: VoiceEngineState = (() => {
    if (tutor.isStreaming) return "thinking";
    if (voice.isSpeaking) return "speaking";
    if (voice.isListening) return "listening";
    if (voice.voiceError || tutor.chatError) return "error";
    return "idle";
  })();

  const handleLanguageChange = (lang: LearningLanguage) => {
    if (lang === activeLanguage) return;
    voice.stopListening(true);
    voice.stopSpeaking();
    tutor.resetSession();
    setActiveLanguage(lang);
    showToast(`${LANGUAGE_META[lang].nameUz} tanlandi`);
  };

  const handleModeSelect = (mode: RoleplayModeId) => {
    if (mode === activeMode && !tutor.session?.endedAt) return;
    voice.stopListening(true);
    voice.stopSpeaking();
    tutor.resetSession();
    setLanguageMode(activeLanguage, mode);
    showToast(`${getModeById(mode).labelUz} rejimi tanlandi`);
  };

  const handleToggleMic = () => {
    voice.clearVoiceError();
    tutor.clearChatError();
    if (voice.isSpeaking) {
      voice.stopSpeaking();
      voice.startListening();
      return;
    }
    if (voice.isListening) {
      voice.stopListening(false);
    } else {
      voice.startListening();
    }
  };

  const handleStopAll = () => {
    voice.stopListening(true);
    voice.stopSpeaking();
    tutor.abortGeneration();
  };

  const handleOrbPrimaryAction = () => {
    if (tutor.isStreaming || voice.isSpeaking) {
      handleStopAll();
      return;
    }
    if (!voice.sttSupported) {
      toggleTextInput(true);
      return;
    }
    handleToggleMic();
  };

  const handleReplayLast = () => {
    if (!tutor.lastAssistantMessage) return;
    voice.speak(tutor.lastAssistantMessage.content, {
      resumeListeningAfter: false,
    });
  };

  const handleReplayMessage = (text: string) => {
    voice.speak(text, { resumeListeningAfter: false });
  };

  const handleEndSession = async () => {
    voice.stopListening(true);
    voice.stopSpeaking();
    setInspectedFeedback(null);
    setInspectedSessionId(tutor.session?.id ?? null);
    setFeedbackModalOpen(true);
    const { session: ended, feedback } = await tutor.endSessionAndAnalyze();
    setInspectedSessionId(ended?.id ?? null);
    if (feedback) {
      setInspectedFeedback(feedback);
    }
  };

  const handleSpeakTerm = (term: string, language: LearningLanguage) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const voices = window.speechSynthesis.getVoices();
      const chosen = pickBestVoice(
        voices,
        language,
        preferences.profiles[language].voiceSettings.voiceURI,
        preferences.profiles[language].voiceSettings.genderPref
      );
      const u = new SpeechSynthesisUtterance(term);
      u.lang = chosen?.lang ?? LANGUAGE_META[language].locale;
      if (chosen) u.voice = chosen;
      u.rate = preferences.profiles[language].voiceSettings.rate;
      u.volume = preferences.profiles[language].voiceSettings.volume;
      window.speechSynthesis.speak(u);
    } catch {
      // Ignore
    }
  };

  const handleTestVoice = () => {
    const sample =
      activeLanguage === "ru"
        ? "Привет! Я твой голосовой помощник SpeakFlow. Давай поговорим спокойно и уверенно!"
        : "Hi there! I'm SpeakFlow, your voice language tutor. Let's have a relaxed, natural conversation!";
    voice.speak(sample, { resumeListeningAfter: false });
  };

  const hasProvider = Boolean(serverConfig?.hasAnyProvider);
  const currentError = tutor.chatError ?? voice.voiceError;
  const activeModeDef = getModeById(activeMode);

  if (!hydrated) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#060d1f] text-slate-300">
        <div className="flex items-center gap-2 text-sm">
          <Sparkles className="h-4 w-4 animate-pulse text-sky-400" aria-hidden="true" />
          <span>SpeakFlow AI yuklanmoqda...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <HeaderBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        language={activeLanguage}
        onLanguageChange={handleLanguageChange}
        level={activeLevel}
        onLevelChange={(lvl) => setLanguageLevel(activeLanguage, lvl)}
        elapsedSeconds={tutor.elapsedSeconds}
        sessionActive={Boolean(tutor.session && !tutor.session.endedAt)}
        serverConfig={serverConfig}
        onOpenVoiceSettings={() => setVoiceModalOpen(true)}
        onOpenProviderSettings={() => setProviderModalOpen(true)}
        vocabCount={vocabulary.length}
      />

      {/* Toast notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 z-40 inline-flex -translate-x-1/2 items-center gap-2 rounded-full border border-sky-400/35 bg-[#0e2046]/95 px-4 py-2 text-xs font-medium text-sky-100 shadow-xl backdrop-blur-md"
        >
          <CheckCircle2 className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-4 sm:px-6 sm:py-5">
        {activeTab === "studio" && (
          <div className="flex flex-col gap-4">
            {/* Setup banner if no server API key configured */}
            {serverConfig && !hasProvider && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-100">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                  <div>
                    <span className="font-semibold">AI javoblari uchun bepul API kalit kerak: </span>
                    <span className="text-amber-100/90">
                      Mikrofon va ovozni sinashingiz mumkin, ammo real AI suhbat uchun `.env.local` fayliga Groq, Gemini yoki OpenRouter kalitini qo&apos;shing.
                    </span>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setProviderModalOpen(true)}
                  className="border-amber-300/50 text-amber-100 hover:bg-amber-500/20"
                >
                  Sozlash qo&apos;llanmasi
                </Button>
              </div>
            )}

            {/* Mode selector */}
            <ModeSelector
              language={activeLanguage}
              selectedMode={activeMode}
              onSelectMode={handleModeSelect}
              disabled={tutor.isStreaming}
            />

            {/* Main 2-column responsive studio */}
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:items-start">
              {/* Left: Glowing Voice Stage & Controls */}
              <div className="flex flex-col justify-between gap-4 rounded-3xl border border-sky-400/20 bg-[#0b1630]/75 p-5 shadow-[0_16px_50px_-24px_rgba(2,6,23,0.9)] backdrop-blur-md sm:p-6">
                {/* Active context header */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-sky-300">
                      {LANGUAGE_META[activeLanguage].nameUz} · {activeLevel}
                    </p>
                    <h1 className="text-base font-semibold text-white">
                      {activeModeDef.labelUz}
                    </h1>
                  </div>
                  {tutor.session && tutor.session.messages.length > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        handleStopAll();
                        tutor.resetSession();
                        showToast("Yangi suhbatga tayyor");
                      }}
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Yangi suhbat</span>
                    </Button>
                  )}
                </div>

                {/* Error callout */}
                {currentError && (
                  <div
                    role="alert"
                    className="flex items-start justify-between gap-2 rounded-2xl border border-rose-400/35 bg-rose-500/12 px-3.5 py-2.5 text-xs text-rose-100"
                  >
                    <div className="flex items-start gap-2">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
                      <span className="leading-relaxed">{currentError}</span>
                    </div>
                    <button
                      type="button"
                      aria-label="Xatoni yopish"
                      onClick={() => {
                        voice.clearVoiceError();
                        tutor.clearChatError();
                      }}
                      className="rounded-lg p-0.5 text-rose-200 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {/* Signature Voice Orb */}
                <VoiceOrb
                  state={orbState}
                  micLevel={voice.micLevel}
                  reduceMotion={preferences.reduceVisualMotion}
                  onToggleMotion={() => toggleReduceVisualMotion()}
                  onPrimaryAction={handleOrbPrimaryAction}
                  statusSubtext={
                    voice.isListening
                      ? `Jimlik chegarasi: ${(activeVoiceSettings.silenceThresholdMs / 1000).toFixed(1)} s · gap tugagach yuboriladi`
                      : voice.activeVoice
                      ? `Ovoz: ${voice.activeVoice.name.replace(/^Microsoft\s+/i, "").slice(0, 32)}`
                      : undefined
                  }
                />

                {/* Action controls + text fallback */}
                <SessionControls
                  isListening={voice.isListening}
                  isSpeaking={voice.isSpeaking}
                  isStreaming={tutor.isStreaming}
                  hasMessages={Boolean(tutor.session?.messages.length)}
                  hasLastAssistant={Boolean(tutor.lastAssistantMessage)}
                  sttSupported={voice.sttSupported}
                  conversationMode={activeVoiceSettings.conversationMode}
                  showTextInput={preferences.showTextInput}
                  isGeneratingFeedback={tutor.isGeneratingFeedback}
                  liveDraft={voice.liveDraft}
                  placeholder={activeModeDef.starterHint[activeLanguage]}
                  onToggleMic={handleToggleMic}
                  onStopAll={handleStopAll}
                  onReplayLast={handleReplayLast}
                  onToggleConversationMode={() =>
                    updateVoiceSettings(activeLanguage, {
                      conversationMode: !activeVoiceSettings.conversationMode,
                    })
                  }
                  onToggleTextInput={() => toggleTextInput()}
                  onSubmitText={(text) => {
                    voice.stopListening(true);
                    voice.stopSpeaking();
                    void tutor.sendUserMessage(text, "text");
                  }}
                  onSubmitDraftNow={voice.submitDraftNow}
                  onEndSession={() => void handleEndSession()}
                />
              </div>

              {/* Right: Live Transcript */}
              <TranscriptPanel
                messages={tutor.session?.messages ?? []}
                language={activeLanguage}
                mode={activeMode}
                isStreaming={tutor.isStreaming}
                onReplayMessage={handleReplayMessage}
                onStartConversation={() => void tutor.startConversation()}
                onSaveVocabQuick={async (term, translationUz, example) => {
                  const ok = await addVocabulary({
                    language: activeLanguage,
                    term,
                    translationUz,
                    example,
                    sessionId: tutor.session?.id,
                  });
                  return ok;
                }}
                canStartAI={hasProvider}
                onOpenProviderSettings={() => setProviderModalOpen(true)}
              />
            </div>
          </div>
        )}

        {activeTab === "history" && (
          <HistoryPanel
            sessions={sessions}
            activeLanguage={activeLanguage}
            onOpenSession={(session: TutorSession) => {
              setActiveLanguage(session.language);
              setLanguageMode(session.language, session.mode);
              setLanguageLevel(session.language, session.level);
              tutor.loadExistingSession(session);
              setActiveTab("studio");
            }}
            onViewFeedback={(session: TutorSession) => {
              setInspectedSessionId(session.id);
              setInspectedFeedback(session.feedback ?? null);
              setFeedbackModalOpen(true);
            }}
            onDeleteSession={(id) => {
              void deleteSession(id);
              showToast("Suhbat o'chirildi");
            }}
          />
        )}

        {activeTab === "vocab" && (
          <VocabularyPanel
            items={vocabulary}
            activeLanguage={activeLanguage}
            onAdd={async (item) => {
              const ok = await addVocabulary(item);
              showToast(ok ? "Lug'atga qo'shildi" : "Bu so'z allaqachon bor");
              return ok;
            }}
            onToggleMastered={(id) => void toggleVocabMastered(id)}
            onDelete={(id) => void deleteVocabulary(id)}
            onSpeakTerm={handleSpeakTerm}
          />
        )}

        {activeTab === "progress" && (
          <ProgressDashboard
            stats={stats}
            levels={{
              en: preferences.profiles.en.level,
              ru: preferences.profiles.ru.level,
            }}
            onClearAllData={() => {
              void clearAllData();
              tutor.resetSession();
              showToast("Barcha lokal ma'lumotlar tozalandi");
            }}
          />
        )}
      </main>

      {/* Native <dialog> Modals */}
      <VoiceSettingsDialog
        open={voiceModalOpen}
        onClose={() => setVoiceModalOpen(false)}
        language={activeLanguage}
        settings={activeVoiceSettings}
        rankedVoices={voice.rankedVoices}
        sttSupported={voice.sttSupported}
        ttsSupported={voice.ttsSupported}
        onUpdateSettings={(partial) => updateVoiceSettings(activeLanguage, partial)}
        onTestVoice={handleTestVoice}
      />

      <ProviderSettingsDialog
        open={providerModalOpen}
        onClose={() => setProviderModalOpen(false)}
        serverConfig={serverConfig}
        selectedProvider={preferences.selectedProvider}
        selectedModel={preferences.selectedModel}
        onSelectProvider={(provider, model) => {
          setProviderSelection(provider, model);
          showToast("Provayder tanlovi saqlandi");
        }}
        onRefreshConfig={refreshServerConfig}
      />

      <SessionFeedbackDialog
        open={feedbackModalOpen}
        onClose={() => setFeedbackModalOpen(false)}
        feedback={inspectedFeedback}
        isLoading={tutor.isGeneratingFeedback}
        error={tutor.feedbackError}
        onSaveAllVocab={(items) =>
          addSuggestedVocabBatch(items, inspectedSessionId ?? undefined)
        }
        onStartNewSession={() => {
          setFeedbackModalOpen(false);
          tutor.resetSession();
          setActiveTab("studio");
        }}
      />
    </div>
  );
}
