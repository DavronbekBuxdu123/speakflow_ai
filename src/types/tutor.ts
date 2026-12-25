export type LearningLanguage = "en" | "ru";

export type SpeechLocale = "en-US" | "ru-RU";

export type CefrLevel = "A1" | "A2" | "B1" | "B2" | "C1";

export type RoleplayModeId =
  | "free_conversation"
  | "everyday_life"
  | "travel"
  | "restaurant"
  | "job_interview"
  | "it_client_meeting"
  | "friends"
  | "ielts_speaking";

export type VoiceGenderPref = "any" | "female" | "male";

export type VoiceEngineState =
  | "idle"
  | "listening"
  | "thinking"
  | "speaking"
  | "paused"
  | "error";

export type ProviderId = "groq" | "gemini" | "openrouter" | "custom";

export interface ProviderPreset {
  id: ProviderId;
  label: string;
  descriptionUz: string;
  signupUrl: string;
  envKeyName: string;
  defaultModel: string;
  models: { id: string; label: string; noteUz?: string }[];
  privacyNoteUz: string;
  rateLimitNoteUz: string;
}

export interface ServerProviderStatus {
  id: ProviderId;
  label: string;
  configured: boolean;
  defaultModel: string;
  models: { id: string; label: string; noteUz?: string }[];
}

export interface ServerConfigResponse {
  hasAnyProvider: boolean;
  activeProvider: ProviderId | null;
  activeModel: string | null;
  providers: ServerProviderStatus[];
  rateLimitPerMinute: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  /** True when the user interrupted playback or response stopped early */
  interrupted?: boolean;
  /** Optional quick source tag */
  source?: "voice" | "text";
}

export interface GrammarCorrection {
  original: string;
  corrected: string;
  explanationUz: string;
}

export interface NaturalAlternative {
  basic: string;
  natural: string;
  contextUz: string;
}

export interface SuggestedVocab {
  term: string;
  translationUz: string;
  example: string;
  language: LearningLanguage;
}

export interface SessionFeedback {
  generatedAt: string;
  overallSummaryUz: string;
  fluencyNoteUz: string;
  strengthsUz: string[];
  mistakes: GrammarCorrection[];
  naturalAlternatives: NaturalAlternative[];
  vocabulary: SuggestedVocab[];
  nextGoalsUz: string[];
  /** Explicit safeguard: transcript-only analysis, never claims audio pronunciation scoring */
  transcriptOnlyNoticeUz: string;
}

export interface TutorSession {
  id: string;
  language: LearningLanguage;
  level: CefrLevel;
  mode: RoleplayModeId;
  topicSummary: string;
  startedAt: string;
  endedAt?: string;
  durationSeconds: number;
  messages: ChatMessage[];
  feedback?: SessionFeedback;
  providerUsed?: string;
}

export interface VocabularyItem {
  id: string;
  language: LearningLanguage;
  term: string;
  translationUz: string;
  example: string;
  sessionId?: string;
  createdAt: string;
  mastered: boolean;
  reviewCount: number;
}

export interface LanguageVoiceSettings {
  voiceURI: string;
  genderPref: VoiceGenderPref;
  rate: number;
  volume: number;
  pitch: number;
  silenceThresholdMs: number;
  autoListenAfterReply: boolean;
  conversationMode: boolean;
  autoSpeakReplies: boolean;
}

export interface LanguageProfile {
  language: LearningLanguage;
  level: CefrLevel;
  lastMode: RoleplayModeId;
  voiceSettings: LanguageVoiceSettings;
  lastTopicSummary?: string;
}

export interface AppPreferences {
  activeLanguage: LearningLanguage;
  selectedProvider: ProviderId | null;
  selectedModel: string | null;
  reduceVisualMotion: boolean;
  showTextInput: boolean;
  profiles: Record<LearningLanguage, LanguageProfile>;
}

export interface RoleplayModeDefinition {
  id: RoleplayModeId;
  labelUz: string;
  shortLabelUz: string;
  descriptionUz: string;
  languages: LearningLanguage[];
  icon: string;
  starterHint: Record<LearningLanguage, string>;
  systemContext: string;
}

export interface RankedVoice {
  voice: SpeechSynthesisVoice;
  score: number;
  genderHint: "female" | "male" | "unknown";
  qualityTag: "natural" | "cloud" | "local";
}

export interface ComputedLanguageStats {
  language: LearningLanguage;
  totalSessions: number;
  completedSessions: number;
  totalSeconds: number;
  totalUserMessages: number;
  totalUserWords: number;
  savedVocabCount: number;
  masteredVocabCount: number;
  streakDays: number;
  lastSessionAt: string | null;
}
