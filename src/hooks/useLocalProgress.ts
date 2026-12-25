"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { DEFAULT_PREFERENCES } from "@/lib/constants";
import {
  computeLanguageStats,
  localStorageAdapter,
} from "@/lib/storage/indexeddb";
import { createId } from "@/lib/utils";
import type {
  AppPreferences,
  CefrLevel,
  LanguageVoiceSettings,
  LearningLanguage,
  ProviderId,
  RoleplayModeId,
  SuggestedVocab,
  TutorSession,
  VocabularyItem,
} from "@/types/tutor";

function mergePreferences(saved: AppPreferences | null): AppPreferences {
  if (!saved) return DEFAULT_PREFERENCES;
  return {
    ...DEFAULT_PREFERENCES,
    ...saved,
    profiles: {
      en: {
        ...DEFAULT_PREFERENCES.profiles.en,
        ...saved.profiles?.en,
        voiceSettings: {
          ...DEFAULT_PREFERENCES.profiles.en.voiceSettings,
          ...saved.profiles?.en?.voiceSettings,
        },
      },
      ru: {
        ...DEFAULT_PREFERENCES.profiles.ru,
        ...saved.profiles?.ru,
        voiceSettings: {
          ...DEFAULT_PREFERENCES.profiles.ru.voiceSettings,
          ...saved.profiles?.ru?.voiceSettings,
        },
      },
    },
  };
}

export function useLocalProgress() {
  const [hydrated, setHydrated] = useState(false);
  const [preferences, setPreferences] = useState<AppPreferences>(DEFAULT_PREFERENCES);
  const [sessions, setSessions] = useState<TutorSession[]>([]);
  const [vocabulary, setVocabulary] = useState<VocabularyItem[]>([]);

  useEffect(() => {
    let active = true;
    async function load() {
      const [savedPrefs, savedSessions, savedVocab] = await Promise.all([
        localStorageAdapter.getPreferences(),
        localStorageAdapter.listSessions(),
        localStorageAdapter.listVocabulary(),
      ]);
      if (!active) return;
      setPreferences(mergePreferences(savedPrefs));
      setSessions(savedSessions);
      setVocabulary(savedVocab);
      setHydrated(true);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const persistPrefs = useCallback((updater: (prev: AppPreferences) => AppPreferences) => {
    setPreferences((prev) => {
      const next = updater(prev);
      void localStorageAdapter.savePreferences(next);
      return next;
    });
  }, []);

  const setActiveLanguage = useCallback(
    (language: LearningLanguage) => {
      persistPrefs((prev) => ({ ...prev, activeLanguage: language }));
    },
    [persistPrefs]
  );

  const setLanguageLevel = useCallback(
    (language: LearningLanguage, level: CefrLevel) => {
      persistPrefs((prev) => ({
        ...prev,
        profiles: {
          ...prev.profiles,
          [language]: { ...prev.profiles[language], level },
        },
      }));
    },
    [persistPrefs]
  );

  const setLanguageMode = useCallback(
    (language: LearningLanguage, mode: RoleplayModeId) => {
      persistPrefs((prev) => ({
        ...prev,
        profiles: {
          ...prev.profiles,
          [language]: { ...prev.profiles[language], lastMode: mode },
        },
      }));
    },
    [persistPrefs]
  );

  const updateVoiceSettings = useCallback(
    (language: LearningLanguage, partial: Partial<LanguageVoiceSettings>) => {
      persistPrefs((prev) => ({
        ...prev,
        profiles: {
          ...prev.profiles,
          [language]: {
            ...prev.profiles[language],
            voiceSettings: {
              ...prev.profiles[language].voiceSettings,
              ...partial,
            },
          },
        },
      }));
    },
    [persistPrefs]
  );

  const setProviderSelection = useCallback(
    (provider: ProviderId | null, model: string | null) => {
      persistPrefs((prev) => ({
        ...prev,
        selectedProvider: provider,
        selectedModel: model,
      }));
    },
    [persistPrefs]
  );

  const setLastTopicSummary = useCallback(
    (language: LearningLanguage, summary: string) => {
      persistPrefs((prev) => ({
        ...prev,
        profiles: {
          ...prev.profiles,
          [language]: { ...prev.profiles[language], lastTopicSummary: summary },
        },
      }));
    },
    [persistPrefs]
  );

  const toggleTextInput = useCallback(
    (show?: boolean) => {
      persistPrefs((prev) => ({
        ...prev,
        showTextInput: typeof show === "boolean" ? show : !prev.showTextInput,
      }));
    },
    [persistPrefs]
  );

  const toggleReduceVisualMotion = useCallback(
    (reduce?: boolean) => {
      persistPrefs((prev) => ({
        ...prev,
        reduceVisualMotion: typeof reduce === "boolean" ? reduce : !prev.reduceVisualMotion,
      }));
    },
    [persistPrefs]
  );

  const saveSession = useCallback(async (session: TutorSession) => {
    setSessions((prev) => {
      const idx = prev.findIndex((s) => s.id === session.id);
      if (idx >= 0) {
        const clone = [...prev];
        clone[idx] = session;
        return clone;
      }
      return [session, ...prev];
    });
    await localStorageAdapter.saveSession(session);
  }, []);

  const deleteSession = useCallback(async (id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
    await localStorageAdapter.deleteSession(id);
  }, []);

  const addVocabulary = useCallback(
    async (
      item: Omit<VocabularyItem, "id" | "createdAt" | "mastered" | "reviewCount">
    ) => {
      const normalizedTerm = item.term.trim().toLowerCase();
      let created: VocabularyItem | null = null;
      setVocabulary((prev) => {
        if (
          prev.some(
            (v) =>
              v.language === item.language &&
              v.term.trim().toLowerCase() === normalizedTerm
          )
        ) {
          return prev;
        }
        created = {
          ...item,
          id: createId("vocab"),
          createdAt: new Date().toISOString(),
          mastered: false,
          reviewCount: 0,
        };
        return [created, ...prev];
      });
      if (created) {
        await localStorageAdapter.saveVocabularyItem(created);
        return true;
      }
      return false;
    },
    []
  );

  const addSuggestedVocabBatch = useCallback(
    async (items: SuggestedVocab[], sessionId?: string) => {
      let addedCount = 0;
      for (const item of items) {
        const ok = await addVocabulary({
          language: item.language,
          term: item.term,
          translationUz: item.translationUz,
          example: item.example,
          sessionId,
        });
        if (ok) addedCount += 1;
      }
      return addedCount;
    },
    [addVocabulary]
  );

  const toggleVocabMastered = useCallback(async (id: string) => {
    let updated: VocabularyItem | null = null;
    setVocabulary((prev) =>
      prev.map((v) => {
        if (v.id !== id) return v;
        updated = {
          ...v,
          mastered: !v.mastered,
          reviewCount: v.reviewCount + 1,
        };
        return updated;
      })
    );
    if (updated) {
      await localStorageAdapter.saveVocabularyItem(updated);
    }
  }, []);

  const deleteVocabulary = useCallback(async (id: string) => {
    setVocabulary((prev) => prev.filter((v) => v.id !== id));
    await localStorageAdapter.deleteVocabularyItem(id);
  }, []);

  const clearAllData = useCallback(async () => {
    await localStorageAdapter.clearAll();
    setSessions([]);
    setVocabulary([]);
    setPreferences(DEFAULT_PREFERENCES);
  }, []);

  const stats = useMemo(
    () => ({
      en: computeLanguageStats("en", sessions, vocabulary),
      ru: computeLanguageStats("ru", sessions, vocabulary),
    }),
    [sessions, vocabulary]
  );

  return {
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
  };
}
