/**
 * Browser Web Speech API capability helpers, minimal strict typings,
 * Uzbek error messages, and safe TTS sentence splitting.
 */

export interface SpeechRecognitionResultAlternativeLike {
  transcript: string;
  confidence: number;
}

export interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionResultAlternativeLike;
}

export interface SpeechRecognitionResultListLike {
  readonly length: number;
  [index: number]: SpeechRecognitionResultLike;
}

export interface SpeechRecognitionEventLike extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
}

export interface SpeechRecognitionErrorEventLike extends Event {
  readonly error: string;
  readonly message?: string;
}

export interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: ((this: SpeechRecognitionLike, ev: Event) => void) | null;
  onend: ((this: SpeechRecognitionLike, ev: Event) => void) | null;
  onerror: ((this: SpeechRecognitionLike, ev: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((this: SpeechRecognitionLike, ev: SpeechRecognitionEventLike) => void) | null;
  onspeechend: ((this: SpeechRecognitionLike, ev: Event) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

export type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

export function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null;
}

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance !== "undefined"
  );
}

export function describeSpeechErrorUz(errorCode: string): string {
  switch (errorCode) {
    case "not-allowed":
    case "service-not-allowed":
      return "Mikrofon ruxsati berilmadi. Brauzer manzil satridagi qulf/mikrofon belgisidan ruxsat yoqing.";
    case "no-speech":
      return "Ovoz aniqlanmadi. Mikrofonga yaqinroq gapiring yoki jimlik chegarasini oshiring.";
    case "audio-capture":
      return "Mikrofon qurilmasi topilmadi yoki boshqa dastur tomonidan band qilingan.";
    case "network":
      return "Brauzer ovozni aniqlash xizmati internetga ulana olmadi. Aloqani tekshiring yoki matn orqali yozing.";
    case "aborted":
      return "";
    case "language-not-supported":
      return "Tanlangan til uchun brauzer ovozni aniqlashni qo'llab-quvvatlamadi.";
    default:
      return "Ovozni aniqlashda vaqtinchalik xato yuz berdi. Qayta urinib ko'ring yoki yozma kiriting.";
  }
}

/**
 * Strip markdown/stage clutter before speaking so TTS sounds clean and human.
 */
export function cleanTextForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\[[^\]]+\]/g, "")
    .replace(/#+\s*/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Split text into natural sentence chunks (max ~170 chars) to prevent
 * Chrome Windows speechSynthesis from clipping long utterances (~15s bug).
 */
export function splitIntoSpeakableChunks(text: string): string[] {
  const cleaned = cleanTextForSpeech(text);
  if (!cleaned) return [];

  const sentenceMatches = cleaned.match(/[^.!?…]+[.!?…]*\s*/g) ?? [cleaned];
  const chunks: string[] = [];

  for (const rawSentence of sentenceMatches) {
    const sentence = rawSentence.trim();
    if (!sentence) continue;
    if (sentence.length <= 170) {
      chunks.push(sentence);
      continue;
    }
    // Further split long sentences on commas/semicolons
    const clauses = sentence.split(/(?<=[,;:])\s+/);
    let current = "";
    for (const clause of clauses) {
      if ((current + " " + clause).trim().length <= 170) {
        current = (current + " " + clause).trim();
      } else {
        if (current) chunks.push(current);
        current = clause;
      }
    }
    if (current) chunks.push(current);
  }

  return chunks;
}
