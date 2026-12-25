import type {
  AppPreferences,
  TutorSession,
  VocabularyItem,
} from "@/types/tutor";

/**
 * Clean persistence contract so local IndexedDB can be swapped for a
 * PostgreSQL / REST adapter later without changing UI or hook code.
 */
export interface StorageAdapter {
  getPreferences(): Promise<AppPreferences | null>;
  savePreferences(prefs: AppPreferences): Promise<void>;

  listSessions(): Promise<TutorSession[]>;
  getSession(id: string): Promise<TutorSession | null>;
  saveSession(session: TutorSession): Promise<void>;
  deleteSession(id: string): Promise<void>;

  listVocabulary(): Promise<VocabularyItem[]>;
  saveVocabularyItem(item: VocabularyItem): Promise<void>;
  deleteVocabularyItem(id: string): Promise<void>;

  clearAll(): Promise<void>;
}
