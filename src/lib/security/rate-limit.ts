/**
 * Lightweight in-memory sliding-window rate limiter suitable for single-instance
 * personal MVP deployments. Protects free-tier quotas from accidental loops.
 */

interface Bucket {
  timestamps: number[];
}

const buckets = new Map<string, Bucket>();
const WINDOW_MS = 60_000;
const MAX_TRACKED_KEYS = 500;

function cleanup(now: number) {
  if (buckets.size <= MAX_TRACKED_KEYS) return;
  for (const [key, bucket] of buckets.entries()) {
    const fresh = bucket.timestamps.filter((t) => now - t < WINDOW_MS);
    if (fresh.length === 0) {
      buckets.delete(key);
    } else {
      bucket.timestamps = fresh;
    }
  }
}

export function getConfiguredRateLimit(): number {
  const raw = process.env.RATE_LIMIT_PER_MINUTE;
  const parsed = raw ? Number.parseInt(raw, 10) : NaN;
  if (Number.isFinite(parsed) && parsed >= 3 && parsed <= 120) {
    return parsed;
  }
  return 20;
}

export function checkRateLimit(
  clientKey: string,
  limitPerMinute = getConfiguredRateLimit()
): { allowed: boolean; retryAfterSec: number; remaining: number } {
  const now = Date.now();
  cleanup(now);

  const existing = buckets.get(clientKey);
  const recent = existing ? existing.timestamps.filter((t) => now - t < WINDOW_MS) : [];

  if (recent.length >= limitPerMinute) {
    const oldest = recent[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((WINDOW_MS - (now - oldest)) / 1000));
    buckets.set(clientKey, { timestamps: recent });
    return { allowed: false, retryAfterSec, remaining: 0 };
  }

  recent.push(now);
  buckets.set(clientKey, { timestamps: recent });
  return {
    allowed: true,
    retryAfterSec: 0,
    remaining: Math.max(0, limitPerMinute - recent.length),
  };
}
