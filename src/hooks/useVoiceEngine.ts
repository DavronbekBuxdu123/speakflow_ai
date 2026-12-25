"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { LANGUAGE_META } from "@/lib/constants";
import {
  describeSpeechErrorUz,
  getSpeechRecognitionCtor,
  isSpeechSynthesisSupported,
  splitIntoSpeakableChunks,
  type SpeechRecognitionLike,
} from "@/lib/voice/speech-recognition";
import { pickBestVoice, rankVoicesForLanguage } from "@/lib/voice/voice-ranker";
import type {
  LanguageVoiceSettings,
  LearningLanguage,
  RankedVoice,
} from "@/types/tutor";

interface UseVoiceEngineOptions {
  language: LearningLanguage;
  settings: LanguageVoiceSettings;
  onFinalTranscript: (text: string) => void;
  disabled?: boolean;
}

const emptySubscribe = () => () => {};

export function useVoiceEngine({
  language,
  settings,
  onFinalTranscript,
  disabled = false,
}: UseVoiceEngineOptions) {
  const sttSupported = useSyncExternalStore(
    emptySubscribe,
    () => Boolean(getSpeechRecognitionCtor()),
    () => false
  );
  const ttsSupported = useSyncExternalStore(
    emptySubscribe,
    () => isSpeechSynthesisSupported(),
    () => false
  );
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [finalDraft, setFinalDraft] = useState("");
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [micLevel, setMicLevel] = useState(0);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finalBufferRef = useRef("");
  const interimBufferRef = useRef("");
  const isSpeakingRef = useRef(false);
  const isListeningRef = useRef(false);
  const shouldKeepListeningRef = useRef(false);
  const lastSubmittedRef = useRef<{ text: string; at: number }>({ text: "", at: 0 });
  const speakSessionIdRef = useRef(0);
  const settingsRef = useRef(settings);
  const languageRef = useRef(language);
  const onFinalTranscriptRef = useRef(onFinalTranscript);
  const disabledRef = useRef(disabled);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const startListeningRef = useRef<() => void>(() => {});

  useEffect(() => {
    settingsRef.current = settings;
    languageRef.current = language;
    onFinalTranscriptRef.current = onFinalTranscript;
    disabledRef.current = disabled;
  }, [settings, language, onFinalTranscript, disabled]);

  // Load browser SpeechSynthesis voices asynchronously
  useEffect(() => {
    if (!isSpeechSynthesisSupported()) return;

    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      if (list.length > 0) {
        setVoices(list);
      }
    };

    const initTimer = setTimeout(loadVoices, 0);
    const delayedTimer = setTimeout(loadVoices, 400);
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);

    return () => {
      clearTimeout(initTimer);
      clearTimeout(delayedTimer);
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
    };
  }, []);

  const rankedVoices: RankedVoice[] = useMemo(
    () => rankVoicesForLanguage(voices, language, settings.genderPref),
    [voices, language, settings.genderPref]
  );

  const activeVoice = useMemo(
    () => pickBestVoice(voices, language, settings.voiceURI, settings.genderPref),
    [voices, language, settings.voiceURI, settings.genderPref]
  );

  const stopMicVisualizer = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setMicLevel(0);
  }, []);

  const startMicVisualizer = useCallback(async () => {
    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia) return;
    if (micStreamRef.current) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      if (!isListeningRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      audioCtxRef.current = ctx;
      micStreamRef.current = stream;

      const tick = () => {
        if (!isListeningRef.current) {
          stopMicVisualizer();
          return;
        }
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i += 1) sum += data[i];
        const avg = sum / data.length;
        const normalized = Math.min(1, Math.max(0, (avg - 8) / 72));
        setMicLevel(normalized);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      // Visualizer is optional enhancement; STT still reports real mic errors
    }
  }, [stopMicVisualizer]);

  const clearTimers = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (resumeTimerRef.current) {
      clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
  }, []);

  const stopListening = useCallback(
    (abort = false) => {
      shouldKeepListeningRef.current = false;
      clearTimers();
      isListeningRef.current = false;
      setIsListening(false);
      stopMicVisualizer();

      const rec = recognitionRef.current;
      recognitionRef.current = null;
      if (rec) {
        rec.onstart = null;
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        try {
          if (abort) rec.abort();
          else rec.stop();
        } catch {
          // Ignore already stopped recognition
        }
      }
      setInterimText("");
      finalBufferRef.current = "";
      interimBufferRef.current = "";
      setFinalDraft("");
    },
    [clearTimers, stopMicVisualizer]
  );

  const commitTurn = useCallback(
    (rawText: string) => {
      const text = rawText.replace(/\s+/g, " ").trim();
      if (!text) return;

      // Prevent duplicate rapid submissions
      const now = Date.now();
      if (
        text.toLowerCase() === lastSubmittedRef.current.text.toLowerCase() &&
        now - lastSubmittedRef.current.at < 2500
      ) {
        return;
      }

      lastSubmittedRef.current = { text, at: now };
      finalBufferRef.current = "";
      interimBufferRef.current = "";
      setInterimText("");
      setFinalDraft("");
      clearTimers();

      // Pause mic cleanly while thinking/speaking to prevent echo or overlap
      isListeningRef.current = false;
      setIsListening(false);
      stopMicVisualizer();
      const rec = recognitionRef.current;
      recognitionRef.current = null;
      if (rec) {
        rec.onstart = null;
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        try {
          rec.stop();
        } catch {
          // Ignore
        }
      }

      onFinalTranscriptRef.current(text);
    },
    [clearTimers, stopMicVisualizer]
  );

  const startListening = useCallback(() => {
    if (disabledRef.current) return;
    if (isSpeakingRef.current) return;

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceError(
        "Ushbu brauzer ovozni aniqlashni (Web Speech API) qo'llab-quvvatlamaydi. Chrome yoki Edge ishlating, yoki matn orqali yozing."
      );
      return;
    }

    // Stop any previous instance cleanly
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }

    clearTimers();
    setVoiceError(null);
    finalBufferRef.current = "";
    interimBufferRef.current = "";
    setInterimText("");
    setFinalDraft("");

    const rec = new Ctor();
    rec.lang = LANGUAGE_META[languageRef.current].locale;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    shouldKeepListeningRef.current = true;
    recognitionRef.current = rec;

    const scheduleSilenceSubmit = () => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      const waitMs = Math.min(4000, Math.max(700, settingsRef.current.silenceThresholdMs));
      silenceTimerRef.current = setTimeout(() => {
        const combined = `${finalBufferRef.current} ${interimBufferRef.current}`.trim();
        if (combined && !isSpeakingRef.current) {
          commitTurn(combined);
        }
      }, waitMs);
    };

    rec.onstart = () => {
      isListeningRef.current = true;
      setIsListening(true);
      setVoiceError(null);
      void startMicVisualizer();
    };

    rec.onresult = (event) => {
      // Echo safeguard: ignore any recognition callback while AI speaks
      if (isSpeakingRef.current) return;

      let newFinal = finalBufferRef.current;
      let newInterim = "";

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const transcript = result[0]?.transcript ?? "";
        if (result.isFinal) {
          newFinal = `${newFinal} ${transcript}`.trim();
        } else {
          newInterim = `${newInterim} ${transcript}`.trim();
        }
      }

      finalBufferRef.current = newFinal;
      interimBufferRef.current = newInterim;
      setFinalDraft(newFinal);
      setInterimText(newInterim);

      if (newFinal || newInterim) {
        scheduleSilenceSubmit();
      }
    };

    rec.onerror = (event) => {
      const code = event.error;
      if (code === "aborted") return;
      if (code === "no-speech") {
        // Soft handling: let conversation mode restart cleanly instead of alarming
        if (!shouldKeepListeningRef.current) {
          setVoiceError(describeSpeechErrorUz(code));
        }
        return;
      }
      const message = describeSpeechErrorUz(code);
      if (message) setVoiceError(message);
      if (code === "not-allowed" || code === "service-not-allowed" || code === "audio-capture") {
        shouldKeepListeningRef.current = false;
        isListeningRef.current = false;
        setIsListening(false);
        stopMicVisualizer();
      }
    };

    rec.onend = () => {
      // Flush anything already captured if recognition timed out naturally
      const combined = `${finalBufferRef.current} ${interimBufferRef.current}`.trim();
      if (combined && !isSpeakingRef.current) {
        commitTurn(combined);
        return;
      }

      isListeningRef.current = false;
      setIsListening(false);
      stopMicVisualizer();
      recognitionRef.current = null;

      // Avoid endless tight loops: restart gently ONLY when user explicitly left mic active
      if (
        shouldKeepListeningRef.current &&
        !isSpeakingRef.current &&
        !disabledRef.current &&
        settingsRef.current.conversationMode
      ) {
        resumeTimerRef.current = setTimeout(() => {
          if (shouldKeepListeningRef.current && !isSpeakingRef.current && !disabledRef.current) {
            startListeningRef.current();
          }
        }, 550);
      }
    };

    try {
      rec.start();
    } catch {
      setVoiceError("Mikrofonni ishga tushirib bo'lmadi. Biroz kutib qayta urinib ko'ring.");
      isListeningRef.current = false;
      setIsListening(false);
      stopMicVisualizer();
    }
  }, [clearTimers, commitTurn, startMicVisualizer, stopMicVisualizer]);

  const stopSpeaking = useCallback(() => {
    speakSessionIdRef.current += 1;
    isSpeakingRef.current = false;
    setIsSpeaking(false);
    if (isSpeechSynthesisSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }, []);

  const speak = useCallback(
    (
      text: string,
      options?: {
        onComplete?: () => void;
        resumeListeningAfter?: boolean;
        voiceOverride?: SpeechSynthesisVoice | null;
      }
    ) => {
      if (!isSpeechSynthesisSupported()) {
        setVoiceError("Bu brauzerda ovoz chiqarish (SpeechSynthesis) mavjud emas.");
        options?.onComplete?.();
        return;
      }

      const chunks = splitIntoSpeakableChunks(text);
      if (chunks.length === 0) {
        options?.onComplete?.();
        return;
      }

      // Immediately kill recognition before audio starts (echo prevention)
      stopListening(true);
      stopSpeaking();

      const currentId = speakSessionIdRef.current;
      isSpeakingRef.current = true;
      setIsSpeaking(true);
      setVoiceError(null);

      const availableVoices = window.speechSynthesis.getVoices();
      const chosenVoice =
        options?.voiceOverride ??
        pickBestVoice(
          availableVoices.length > 0 ? availableVoices : voices,
          languageRef.current,
          settingsRef.current.voiceURI,
          settingsRef.current.genderPref
        );

      const locale = LANGUAGE_META[languageRef.current].locale;
      let index = 0;

      const finish = () => {
        if (speakSessionIdRef.current !== currentId) return;
        isSpeakingRef.current = false;
        setIsSpeaking(false);
        options?.onComplete?.();

        const shouldResume =
          options?.resumeListeningAfter ??
          (settingsRef.current.conversationMode && settingsRef.current.autoListenAfterReply);

        if (shouldResume && !disabledRef.current) {
          // 420ms acoustic tail delay so speaker audio doesn't bleed back into mic
          resumeTimerRef.current = setTimeout(() => {
            if (!isSpeakingRef.current && !disabledRef.current) {
              startListening();
            }
          }, 420);
        }
      };

      const speakNext = () => {
        if (speakSessionIdRef.current !== currentId) return;
        if (index >= chunks.length) {
          finish();
          return;
        }
        const chunkText = chunks[index];
        index += 1;

        const utterance = new SpeechSynthesisUtterance(chunkText);
        utterance.lang = chosenVoice?.lang ?? locale;
        if (chosenVoice) utterance.voice = chosenVoice;
        utterance.rate = Math.min(1.6, Math.max(0.6, settingsRef.current.rate));
        utterance.volume = Math.min(1, Math.max(0, settingsRef.current.volume));
        utterance.pitch = Math.min(1.5, Math.max(0.6, settingsRef.current.pitch));

        utterance.onend = () => {
          speakNext();
        };

        utterance.onerror = (ev) => {
          // Interrupted / canceled errors happen normally on stop/barge-in
          if (ev.error === "interrupted" || ev.error === "canceled") return;
          if (speakSessionIdRef.current !== currentId) return;
          setVoiceError("Ovozni o'qishda xatolik yuz berdi. Boshqa ovoz tanlab ko'ring.");
          finish();
        };

        try {
          window.speechSynthesis.speak(utterance);
        } catch {
          setVoiceError("SpeechSynthesis ishga tushmadi.");
          finish();
        }
      };

      speakNext();
    },
    [startListening, stopListening, stopSpeaking, voices]
  );

  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  // Global cleanup on unmount
  useEffect(() => {
    return () => {
      shouldKeepListeningRef.current = false;
      clearTimers();
      stopMicVisualizer();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore
        }
      }
      if (isSpeechSynthesisSupported()) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }
    };
  }, [clearTimers, stopMicVisualizer]);

  const submitDraftNow = useCallback(() => {
    const combined = `${finalBufferRef.current} ${interimBufferRef.current}`.trim();
    if (combined) commitTurn(combined);
  }, [commitTurn]);

  const clearVoiceError = useCallback(() => setVoiceError(null), []);

  return {
    sttSupported,
    ttsSupported,
    voices,
    rankedVoices,
    activeVoice,
    isListening,
    isSpeaking,
    interimText,
    finalDraft,
    liveDraft: `${finalDraft} ${interimText}`.trim(),
    voiceError,
    micLevel,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    submitDraftNow,
    clearVoiceError,
  };
}
