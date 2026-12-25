/**
 * Input sanitization & bounded-history safeguards for LLM proxy routes.
 * Keeps user transcripts isolated from system instructions.
 */

export const MAX_MESSAGE_CHARS = 2000;
export const MAX_HISTORY_MESSAGES = 20;
export const MAX_REQUEST_BYTES = 48 * 1024; // 48 KB hard cap
export const MAX_TOPIC_SUMMARY_CHARS = 500;
export const MAX_MODEL_ID_CHARS = 120;

export function stripControlChars(input: string): string {
  // Preserve newline and tab, strip other ASCII control chars
  return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

export function sanitizeUserText(input: string, maxLen = MAX_MESSAGE_CHARS): string {
  const cleaned = stripControlChars(input).trim();
  if (cleaned.length <= maxLen) return cleaned;
  return cleaned.slice(0, maxLen);
}

export function sanitizeModelId(input: string | undefined | null): string | undefined {
  if (!input) return undefined;
  const cleaned = input.trim();
  if (!cleaned || cleaned.length > MAX_MODEL_ID_CHARS) return undefined;
  // Allow common provider/model chars only
  if (!/^[a-zA-Z0-9._:/-]+$/.test(cleaned)) return undefined;
  return cleaned;
}

/**
 * Neutralize obvious prompt-override delimiter sequences inside untrusted user transcripts
 * without breaking natural spoken language.
 */
export function frameUserTranscript(text: string): string {
  const safe = sanitizeUserText(text);
  return safe.replace(/<\/?(system|instructions|developer_override)>/gi, "[filtered-tag]");
}

export function isValidPayloadSize(request: Request, maxBytes = MAX_REQUEST_BYTES): boolean {
  const contentLength = request.headers.get("content-length");
  if (!contentLength) return true; // Will also verify after reading text
  const parsed = Number.parseInt(contentLength, 10);
  if (Number.isNaN(parsed)) return true;
  return parsed <= maxBytes;
}

export function getClientIdentifier(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim().slice(0, 64);
  return "local-client";
}
