import { countWords } from "@/lib/utils";
import type { StorageAdapter } from "@/lib/storage/adapter";
import type {
  AppPreferences,
  ComputedLanguageStats,
  LearningLanguage,
  TutorSession,
  VocabularyItem,
} from "@/types/tutor";

const DB_NAME = "speakflow_ai_db";
const DB_VERSION = 1;
const STORE_META = "meta";
const STORE_SESSIONS = "sessions";
const STORE_VOCAB = "vocabulary";
const PREFS_KEY = "app_preferences";

const LS_PREFS_KEY = "speakflow_prefs_v1";
const LS_SESSIONS_KEY = "speakflow_sessions_v1";
const LS_VOCAB_KEY = "speakflow_vocab_v1";

function hasIndexedDB(): boolean {
  return typeof window !== "undefined" && typeof window.indexedDB !== "undefined";
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB open failed"));
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META);
      }
      if (!db.objectStoreNames.contains(STORE_SESSIONS)) {
        const store = db.createObjectStore(STORE_SESSIONS, { keyPath: "id" });
        store.createIndex("startedAt", "startedAt", { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_VOCAB)) {
        const store = db.createObjectStore(STORE_VOCAB, { keyPath: "id" });
        store.createIndex("createdAt", "createdAt", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
  });
}

function runTx<T>(
  storeName: string,
  mode: IDBTransactionMode,
  executor: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openDatabase().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = executor(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error("IndexedDB request failed"));
        tx.oncomplete = () => db.close();
        tx.onerror = () => {
          db.close();
          reject(tx.error ?? new Error("IndexedDB transaction failed"));
        };
      })
  );
}

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocalJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Quota or private-mode error; ignore gracefully
  }
}

export const localStorageAdapter: StorageAdapter = {
  async getPreferences() {
    if (typeof window === "undefined") return null;
    if (hasIndexedDB()) {
      try {
        const result = await runTx<AppPreferences | undefined>(
          STORE_META,
          "readonly",
          (store) => store.get(PREFS_KEY)
        );
        if (result) return result;
      } catch {
        // Fallback below
      }
    }
    return readLocalJson<AppPreferences | null>(LS_PREFS_KEY, null);
  },

  async savePreferences(prefs) {
    if (typeof window === "undefined") return;
    if (hasIndexedDB()) {
      try {
        await runTx(STORE_META, "readwrite", (store) => store.put(prefs, PREFS_KEY));
        return;
      } catch {
        // Fallback below
      }
    }
    writeLocalJson(LS_PREFS_KEY, prefs);
  },

  async listSessions() {
    if (typeof window === "undefined") return [];
    let rows: TutorSession[] = [];
    if (hasIndexedDB()) {
      try {
        rows = await runTx<TutorSession[]>(STORE_SESSIONS, "readonly", (store) =>
          store.getAll()
        );
      } catch {
        rows = readLocalJson<TutorSession[]>(LS_SESSIONS_KEY, []);
      }
    } else {
      rows = readLocalJson<TutorSession[]>(LS_SESSIONS_KEY, []);
    }
    return rows.sort(
      (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
    );
  },

  async getSession(id) {
    if (typeof window === "undefined") return null;
    if (hasIndexedDB()) {
      try {
        const found = await runTx<TutorSession | undefined>(
          STORE_SESSIONS,
          "readonly",
          (store) => store.get(id)
        );
        return found ?? null;
      } catch {
        // Fallback
      }
    }
    const all = readLocalJson<TutorSession[]>(LS_SESSIONS_KEY, []);
    return all.find((s) => s.id === id) ?? null;
  },

  async saveSession(session) {
    if (typeof window === "undefined") return;
    if (hasIndexedDB()) {
      try {
        await runTx(STORE_SESSIONS, "readwrite", (store) => store.put(session));
        return;
      } catch {
        // Fallback
      }
    }
    const all = readLocalJson<TutorSession[]>(LS_SESSIONS_KEY, []);
    const idx = all.findIndex((s) => s.id === session.id);
    if (idx >= 0) {
      all[idx] = session;
    } else {
      all.unshift(session);
    }
    writeLocalJson(LS_SESSIONS_KEY, all.slice(0, 120));
  },

  async deleteSession(id) {
    if (typeof window === "undefined") return;
    if (hasIndexedDB()) {
      try {
        await runTx(STORE_SESSIONS, "readwrite", (store) => store.delete(id));
        return;
      } catch {
        // Fallback
      }
    }
    const all = readLocalJson<TutorSession[]>(LS_SESSIONS_KEY, []);
    writeLocalJson(
      LS_SESSIONS_KEY,
      all.filter((s) => s.id !== id)
    );
  },

  async listVocabulary() {
    if (typeof window === "undefined") return [];
    let rows: VocabularyItem[] = [];
    if (hasIndexedDB()) {
      try {
        rows = await runTx<VocabularyItem[]>(STORE_VOCAB, "readonly", (store) =>
          store.getAll()
        );
      } catch {
        rows = readLocalJson<VocabularyItem[]>(LS_VOCAB_KEY, []);
      }
    } else {
      rows = readLocalJson<VocabularyItem[]>(LS_VOCAB_KEY, []);
    }
    return rows.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async saveVocabularyItem(item) {
    if (typeof window === "undefined") return;
    if (hasIndexedDB()) {
      try {
        await runTx(STORE_VOCAB, "readwrite", (store) => store.put(item));
        return;
      } catch {
        // Fallback
      }
    }
    const all = readLocalJson<VocabularyItem[]>(LS_VOCAB_KEY, []);
    const idx = all.findIndex((v) => v.id === item.id);
    if (idx >= 0) {
      all[idx] = item;
    } else {
      all.unshift(item);
    }
    writeLocalJson(LS_VOCAB_KEY, all.slice(0, 500));
  },

  async deleteVocabularyItem(id) {
    if (typeof window === "undefined") return;
    if (hasIndexedDB()) {
      try {
        await runTx(STORE_VOCAB, "readwrite", (store) => store.delete(id));
        return;
      } catch {
        // Fallback
      }
    }
    const all = readLocalJson<VocabularyItem[]>(LS_VOCAB_KEY, []);
    writeLocalJson(
      LS_VOCAB_KEY,
      all.filter((v) => v.id !== id)
    );
  },

  async clearAll() {
    if (typeof window === "undefined") return;
    if (hasIndexedDB()) {
      try {
        const db = await openDatabase();
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction([STORE_META, STORE_SESSIONS, STORE_VOCAB], "readwrite");
          tx.objectStore(STORE_META).clear();
          tx.objectStore(STORE_SESSIONS).clear();
          tx.objectStore(STORE_VOCAB).clear();
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => {
            db.close();
            reject(tx.error);
          };
        });
      } catch {
        // Continue to clear localStorage
      }
    }
    window.localStorage.removeItem(LS_PREFS_KEY);
    window.localStorage.removeItem(LS_SESSIONS_KEY);
    window.localStorage.removeItem(LS_VOCAB_KEY);
  },
};

function dateKeyLocal(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function computeStreakDays(sessions: TutorSession[]): number {
  const activeDays = new Set<string>();
  for (const s of sessions) {
    if (s.messages.some((m) => m.role === "user")) {
      const k = dateKeyLocal(s.startedAt);
      if (k) activeDays.add(k);
    }
  }
  if (activeDays.size === 0) return 0;

  let streak = 0;
  const cursor = new Date();
  const todayKey = dateKeyLocal(cursor.toISOString());
  if (!activeDays.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (true) {
    const key = dateKeyLocal(cursor.toISOString());
    if (!activeDays.has(key)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function computeLanguageStats(
  language: LearningLanguage,
  sessions: TutorSession[],
  vocabulary: VocabularyItem[]
): ComputedLanguageStats {
  const langSessions = sessions.filter((s) => s.language === language);
  const langVocab = vocabulary.filter((v) => v.language === language);

  let totalSeconds = 0;
  let totalUserMessages = 0;
  let totalUserWords = 0;
  let completedSessions = 0;

  for (const s of langSessions) {
    totalSeconds += Math.max(0, s.durationSeconds || 0);
    if (s.endedAt || s.feedback) completedSessions += 1;
    for (const m of s.messages) {
      if (m.role === "user") {
        totalUserMessages += 1;
        totalUserWords += countWords(m.content);
      }
    }
  }

  return {
    language,
    totalSessions: langSessions.length,
    completedSessions,
    totalSeconds,
    totalUserMessages,
    totalUserWords,
    savedVocabCount: langVocab.length,
    masteredVocabCount: langVocab.filter((v) => v.mastered).length,
    streakDays: computeStreakDays(langSessions),
    lastSessionAt: langSessions[0]?.startedAt ?? null,
  };
}
