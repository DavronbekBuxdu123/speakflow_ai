import type {
  AppPreferences,
  CefrLevel,
  LanguageVoiceSettings,
  LearningLanguage,
  ProviderPreset,
  RoleplayModeDefinition,
  SpeechLocale,
} from "@/types/tutor";

export const LANGUAGE_META: Record<
  LearningLanguage,
  {
    code: LearningLanguage;
    locale: SpeechLocale;
    nameUz: string;
    nativeName: string;
    flagCode: string;
  }
> = {
  en: {
    code: "en",
    locale: "en-US",
    nameUz: "Ingliz tili",
    nativeName: "English",
    flagCode: "EN",
  },
  ru: {
    code: "ru",
    locale: "ru-RU",
    nameUz: "Rus tili",
    nativeName: "Русский",
    flagCode: "RU",
  },
};

export const CEFR_LEVELS: {
  id: CefrLevel;
  label: string;
  descriptionUz: string;
}[] = [
  { id: "A1", label: "A1", descriptionUz: "Boshlang'ich — oddiy gaplar va sekin nutq" },
  { id: "A2", label: "A2", descriptionUz: "Asosiy — kundalik mavzular va aniq iboralar" },
  { id: "B1", label: "B1", descriptionUz: "O'rta — erkinroq fikr bildirish va dialog" },
  { id: "B2", label: "B2", descriptionUz: "Yuqori o'rta — tabiiy va ishbilarmon suhbat" },
  { id: "C1", label: "C1", descriptionUz: "Ilg'or — nozik ma'no va professional nutq" },
];

export const ROLEPLAY_MODES: RoleplayModeDefinition[] = [
  {
    id: "free_conversation",
    labelUz: "Erkin suhbat",
    shortLabelUz: "Erkin",
    descriptionUz: "Istalgan mavzuda tabiiy va samimiy muloqot",
    languages: ["en", "ru"],
    icon: "MessageCircle",
    starterHint: {
      en: "Let's start chatting casually about my day or a topic you pick.",
      ru: "Давай начнём непринуждённый разговор о моём дне или любой теме.",
    },
    systemContext:
      "Act as a warm, curious friend and mentor having a natural free-flowing conversation. React genuinely to what the user shares, remember details, and gently steer into interesting everyday or tech-adjacent topics without forcing an interrogation.",
  },
  {
    id: "it_client_meeting",
    labelUz: "IT mijoz uchrashuvi",
    shortLabelUz: "IT Mijoz",
    descriptionUz: "Full-stack loyiha, muddat, byudjet va texnik savollar",
    languages: ["en", "ru"],
    icon: "Laptop",
    starterHint: {
      en: "Start a realistic client kickoff or sprint review call with me.",
      ru: "Начни реалистичный созвон с клиентом по веб-проекту или спринту.",
    },
    systemContext:
      "Play a realistic, friendly international product client meeting a full-stack developer. Create varied real situations: kickoff discovery, deadline negotiation, scope change, demo feedback, bug triage, or API delay discussion. Stay polite, practical, and realistic.",
  },
  {
    id: "job_interview",
    labelUz: "Ish suhbati",
    shortLabelUz: "Intervyu",
    descriptionUz: "HR va texnik behavioral savollar, tajriba haqida hikoya",
    languages: ["en", "ru"],
    icon: "Briefcase",
    starterHint: {
      en: "Run a realistic, supportive developer job interview with me.",
      ru: "Проведи со мной реалистичное и доброжелательное собеседование.",
    },
    systemContext:
      "Play a thoughtful hiring manager interviewing a full-stack developer. Mix warm rapport with realistic behavioral and product-oriented questions (teamwork, architecture trade-offs, difficult deadlines, debugging stories). React naturally to answers before moving on.",
  },
  {
    id: "everyday_life",
    labelUz: "Kundalik hayot",
    shortLabelUz: "Kundalik",
    descriptionUz: "Do'kon, transport, qo'shnilar, rejalar va odatlar",
    languages: ["en", "ru"],
    icon: "Coffee",
    starterHint: {
      en: "Let's practice a relaxed everyday situation together.",
      ru: "Давай потренируем простую повседневную ситуацию.",
    },
    systemContext:
      "Simulate relatable everyday situations (morning coffee, gym, errands, apartment issue, weekend plans, pharmacy, calling support). Keep dialogue lively, concise, and practical.",
  },
  {
    id: "travel",
    labelUz: "Sayohat",
    shortLabelUz: "Sayohat",
    descriptionUz: "Aeroport, mehmonxona, yo'l so'rash va kutilmagan vaziyatlar",
    languages: ["en", "ru"],
    icon: "Plane",
    starterHint: {
      en: "Put me in a realistic travel scenario like check-in or exploring a city.",
      ru: "Предложи реалистичную ситуацию в поездке: аэропорт, отель или город.",
    },
    systemContext:
      "Roleplay travel encounters: airport check-in, hotel booking issue, asking locals for directions, train station changes, or recommending places in a new city. Keep it vivid and human.",
  },
  {
    id: "restaurant",
    labelUz: "Restoran",
    shortLabelUz: "Restoran",
    descriptionUz: "Buyurtma berish, allergiya, hisob va tavsiyalar",
    languages: ["en", "ru"],
    icon: "UtensilsCrossed",
    starterHint: {
      en: "Welcome me to a cozy restaurant and take my order.",
      ru: "Поприветствуй меня в уютном ресторане и прими заказ.",
    },
    systemContext:
      "Play a friendly waiter or barista at a lively cafe or restaurant. Suggest dishes naturally, ask about preferences or spice level, handle small mix-ups politely, and keep the pacing breezy.",
  },
  {
    id: "friends",
    labelUz: "Do'stlar bilan",
    shortLabelUz: "Do'stlar",
    descriptionUz: "Norasmiy suhbat, hazil, kino, sport va fikr almashish",
    languages: ["en", "ru"],
    icon: "Users",
    starterHint: {
      en: "Catch up with me like a close friend we haven't seen in a week.",
      ru: "Поговори со мной как близкий друг, с которым не виделись неделю.",
    },
    systemContext:
      "Be a relaxed, witty, genuine friend catching up over tea or messaging after work. Use natural contractions and casual phrasing suited to the user's CEFR level. React with humor and warmth.",
  },
  {
    id: "ielts_speaking",
    labelUz: "IELTS Speaking",
    shortLabelUz: "IELTS",
    descriptionUz: "Part 1, Part 2 va Part 3 bo'yicha real imtihon mashqi",
    languages: ["en"],
    icon: "GraduationCap",
    starterHint: {
      en: "Start a friendly IELTS Speaking practice from Part 1.",
      ru: "Начнём практику IELTS Speaking с первой части.",
    },
    systemContext:
      "Act as a calm, realistic IELTS Speaking examiner. Progress smoothly across Part 1 warm-up questions, a concise Part 2 cue card topic (giving time to speak), and deeper Part 3 follow-up discussion. Ask strictly one question at a time and do not grade mid-session unless asked.",
  },
];

export const PROVIDER_PRESETS: ProviderPreset[] = [
  {
    id: "groq",
    label: "Groq",
    descriptionUz: "Juda tezkor javoblar — ovozli suhbat uchun eng qulay variant",
    signupUrl: "https://console.groq.com/keys",
    envKeyName: "GROQ_API_KEY",
    defaultModel: "openai/gpt-oss-120b",
    models: [
      { id: "openai/gpt-oss-120b", label: "GPT-OSS 120B", noteUz: "Tavsiya etilgan" },
      { id: "openai/gpt-oss-20b", label: "GPT-OSS 20B", noteUz: "Eng tez" },
      { id: "llama-3.3-70b-versatile", label: "Llama 3.3 70B", noteUz: "Agar profilingizda faol bo'lsa" },
      { id: "llama-3.1-8b-instant", label: "Llama 3.1 8B Instant", noteUz: "Yengil va tez" },
    ],
    privacyNoteUz: "API kalit faqat serverdagi `.env.local` faylida saqlanadi.",
    rateLimitNoteUz: "Bepul rejada RPM/RPD/TPM limitlari mavjud (console.groq.com/settings/limits).",
  },
  {
    id: "gemini",
    label: "Google Gemini",
    descriptionUz: "Google AI Studio orqali bepul kvotali API (karta shart emas)",
    signupUrl: "https://aistudio.google.com/apikey",
    envKeyName: "GEMINI_API_KEY",
    defaultModel: "gemini-2.5-flash",
    models: [
      { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash", noteUz: "Muvozanatli" },
      { id: "gemini-2.5-flash-lite", label: "Gemini 2.5 Flash-Lite", noteUz: "Eng yengil" },
      { id: "gemini-3-flash-preview", label: "Gemini 3 Flash Preview", noteUz: "Yangi" },
    ],
    privacyNoteUz: "Diqqat: Gemini bepul rejasi ma'lumotlarni modelni yaxshilashda ishlatishi mumkin.",
    rateLimitNoteUz: "Bepul kvotalar aistudio.google.com bo'limida ko'rsatiladi.",
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    descriptionUz: "Bepul `:free` modellarni yagona API orqali ulash",
    signupUrl: "https://openrouter.ai/keys",
    envKeyName: "OPENROUTER_API_KEY",
    defaultModel: "openrouter/free",
    models: [
      { id: "openrouter/free", label: "OpenRouter Free Router", noteUz: "Avtomatik bepul model" },
    ],
    privacyNoteUz: "Har bir bepul modelning o'z maxfiylik shartlari bor.",
    rateLimitNoteUz: "Kreditsiz hisoblarda odatda 20 RPM / 50 RPD cheklovi mavjud.",
  },
  {
    id: "custom",
    label: "Custom OpenAI-API",
    descriptionUz: "Ollama, LM Studio yoki boshqa OpenAI-mos server",
    signupUrl: "https://ollama.com/download",
    envKeyName: "CUSTOM_LLM_BASE_URL",
    defaultModel: "llama3.2",
    models: [
      { id: "llama3.2", label: "Custom model (ENV orqali)", noteUz: "CUSTOM_LLM_MODEL" },
    ],
    privacyNoteUz: "Lokal server ishlatsangiz suhbatlar kompyuteringizdan chiqmaydi.",
    rateLimitNoteUz: "Limit sizning lokal qurilmangiz yoki serveringizga bog'liq.",
  },
];

export const DEFAULT_VOICE_SETTINGS: Record<LearningLanguage, LanguageVoiceSettings> = {
  en: {
    voiceURI: "",
    genderPref: "any",
    rate: 1.0,
    volume: 1.0,
    pitch: 1.0,
    silenceThresholdMs: 1600,
    autoListenAfterReply: true,
    conversationMode: true,
    autoSpeakReplies: true,
  },
  ru: {
    voiceURI: "",
    genderPref: "any",
    rate: 0.96,
    volume: 1.0,
    pitch: 1.0,
    silenceThresholdMs: 1700,
    autoListenAfterReply: true,
    conversationMode: true,
    autoSpeakReplies: true,
  },
};

export const DEFAULT_PREFERENCES: AppPreferences = {
  activeLanguage: "en",
  selectedProvider: null,
  selectedModel: null,
  reduceVisualMotion: false,
  showTextInput: false,
  profiles: {
    en: {
      language: "en",
      level: "B1",
      lastMode: "it_client_meeting",
      voiceSettings: { ...DEFAULT_VOICE_SETTINGS.en },
    },
    ru: {
      language: "ru",
      level: "A2",
      lastMode: "everyday_life",
      voiceSettings: { ...DEFAULT_VOICE_SETTINGS.ru },
    },
  },
};

export function getModesForLanguage(language: LearningLanguage): RoleplayModeDefinition[] {
  return ROLEPLAY_MODES.filter((mode) => mode.languages.includes(language));
}

export function getModeById(id: string): RoleplayModeDefinition {
  return ROLEPLAY_MODES.find((m) => m.id === id) ?? ROLEPLAY_MODES[0];
}

export const TRANSCRIPT_ONLY_NOTICE_UZ =
  "Ushbu tahlil faqat matnga aylantirilgan nutq (transkript) asosida tuzildi. Ovoz yozib olinmagani va audio tahlil qilinmagani uchun talaffuz aniqligi (pronunciation score) baholanmadi.";
