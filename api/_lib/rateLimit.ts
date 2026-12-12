export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAtMs: number;
  retryAfterSeconds: number;
}

interface BucketEntry {
  timestamps: number[];
}

const DEFAULT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const DEFAULT_MAX_REQUESTS = 10;
const MAX_TRACKED_IPS = 2000;

const ipBuckets = new Map<string, BucketEntry>();

function getPositiveIntEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function extractClientIp(
  headers: Record<string, string | string[] | undefined>,
  remoteAddress?: string | null
): string {
  const forwarded = headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded.length > 0 && forwarded[0]) {
    return forwarded[0].split(',')[0].trim();
  }
  const realIp = headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim().length > 0) {
    return realIp.trim();
  }
  return remoteAddress?.trim() || 'unknown-client';
}

export function checkRateLimit(clientKey: string): RateLimitResult {
  const windowMs = getPositiveIntEnv('RATE_LIMIT_WINDOW_MS', DEFAULT_WINDOW_MS);
  const maxRequests = getPositiveIntEnv('RATE_LIMIT_MAX_REQUESTS', DEFAULT_MAX_REQUESTS);
  const now = Date.now();
  const windowStart = now - windowMs;

  // Periodic pruning so long-lived Node processes never leak memory
  if (ipBuckets.size > MAX_TRACKED_IPS) {
    for (const [key, entry] of ipBuckets.entries()) {
      const fresh = entry.timestamps.filter((ts) => ts > windowStart);
      if (fresh.length === 0) {
        ipBuckets.delete(key);
      } else {
        entry.timestamps = fresh;
      }
    }
  }

  const existing = ipBuckets.get(clientKey);
  const validTimestamps = existing
    ? existing.timestamps.filter((ts) => ts > windowStart)
    : [];

  if (validTimestamps.length >= maxRequests) {
    const oldestInWindow = validTimestamps[0];
    const resetAtMs = oldestInWindow + windowMs;
    const retryAfterSeconds = Math.max(1, Math.ceil((resetAtMs - now) / 1000));
    ipBuckets.set(clientKey, { timestamps: validTimestamps });
    return {
      allowed: false,
      limit: maxRequests,
      remaining: 0,
      resetAtMs,
      retryAfterSeconds,
    };
  }

  validTimestamps.push(now);
  ipBuckets.set(clientKey, { timestamps: validTimestamps });

  return {
    allowed: true,
    limit: maxRequests,
    remaining: Math.max(0, maxRequests - validTimestamps.length),
    resetAtMs: validTimestamps[0] + windowMs,
    retryAfterSeconds: 0,
  };
}
