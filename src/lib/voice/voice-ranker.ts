import type {
  LearningLanguage,
  RankedVoice,
  VoiceGenderPref,
} from "@/types/tutor";

const FEMALE_NAME_HINTS = [
  "aria",
  "jenny",
  "ava",
  "emma",
  "sonia",
  "samantha",
  "zira",
  "hazel",
  "susan",
  "michelle",
  "ana",
  "libby",
  "karen",
  "moira",
  "tessa",
  "svetlana",
  "dariya",
  "irina",
  "katya",
  "elena",
  "milena",
  "female",
  "woman",
];

const MALE_NAME_HINTS = [
  "guy",
  "andrew",
  "brian",
  "christopher",
  "david",
  "mark",
  "george",
  "ryan",
  "daniel",
  "alex",
  "fred",
  "dmitry",
  "pavel",
  "yuri",
  "maxim",
  "male",
  "man",
];

export function detectVoiceGender(name: string): "female" | "male" | "unknown" {
  const lower = name.toLowerCase();
  if (FEMALE_NAME_HINTS.some((hint) => lower.includes(hint))) return "female";
  if (MALE_NAME_HINTS.some((hint) => lower.includes(hint))) return "male";
  return "unknown";
}

function getQualityTag(voice: SpeechSynthesisVoice): "natural" | "cloud" | "local" {
  const lower = voice.name.toLowerCase();
  if (lower.includes("natural") || lower.includes("neural") || lower.includes("online")) {
    return "natural";
  }
  if (!voice.localService || lower.includes("google")) {
    return "cloud";
  }
  return "local";
}

export function rankVoicesForLanguage(
  voices: SpeechSynthesisVoice[],
  language: LearningLanguage,
  genderPref: VoiceGenderPref = "any"
): RankedVoice[] {
  const targetPrefix = language === "en" ? "en" : "ru";
  const preferredExact = language === "en" ? "en-us" : "ru-ru";

  const filtered = voices.filter((v) =>
    v.lang.toLowerCase().replace("_", "-").startsWith(targetPrefix)
  );

  const ranked: RankedVoice[] = filtered.map((voice) => {
    const langNorm = voice.lang.toLowerCase().replace("_", "-");
    const nameLower = voice.name.toLowerCase();
    const genderHint = detectVoiceGender(voice.name);
    const qualityTag = getQualityTag(voice);

    let score = 0;

    // Exact locale match (en-US or ru-RU)
    if (langNorm === preferredExact) score += 45;
    else if (language === "en" && langNorm.startsWith("en-gb")) score += 32;
    else score += 20;

    // Natural / Neural / Edge Online voices sound far more human
    if (nameLower.includes("natural")) score += 60;
    if (nameLower.includes("neural")) score += 50;
    if (nameLower.includes("online")) score += 35;

    // Strong familiar Chrome/Edge English & Russian voices
    if (nameLower.includes("aria") || nameLower.includes("ava") || nameLower.includes("andrew")) score += 25;
    if (nameLower.includes("jenny") || nameLower.includes("guy") || nameLower.includes("brian")) score += 22;
    if (nameLower.includes("svetlana") || nameLower.includes("dmitry") || nameLower.includes("dariya")) score += 25;
    if (nameLower.includes("google us english") || nameLower.includes("google русский")) score += 38;
    if (nameLower.includes("google")) score += 20;
    if (nameLower.includes("samantha") || nameLower.includes("milena")) score += 18;

    // Deprioritize robotic legacy voices slightly
    if (nameLower.includes("espeak") || nameLower.includes("compact")) score -= 35;

    if (voice.default) score += 6;

    // Gender preference boost
    if (genderPref !== "any") {
      if (genderHint === genderPref) score += 40;
      else if (genderHint !== "unknown") score -= 18;
    }

    return {
      voice,
      score,
      genderHint,
      qualityTag,
    };
  });

  return ranked.sort((a, b) => b.score - a.score || a.voice.name.localeCompare(b.voice.name));
}

export function pickBestVoice(
  voices: SpeechSynthesisVoice[],
  language: LearningLanguage,
  preferredURI: string,
  genderPref: VoiceGenderPref
): SpeechSynthesisVoice | null {
  const ranked = rankVoicesForLanguage(voices, language, genderPref);
  if (ranked.length === 0) return null;

  if (preferredURI) {
    const exact = ranked.find((r) => r.voice.voiceURI === preferredURI);
    if (exact) return exact.voice;
  }
  return ranked[0]?.voice ?? null;
}

export function formatVoiceDisplayName(voice: SpeechSynthesisVoice): string {
  return voice.name
    .replace(/^Microsoft\s+/i, "")
    .replace(/\s*\(Natural\)\s*/i, " · Natural ")
    .replace(/\s*Online\s*/i, " ")
    .replace(/\s*-\s*English \(United States\)/i, "")
    .replace(/\s*-\s*Russian \(Russia\)/i, "")
    .trim();
}
