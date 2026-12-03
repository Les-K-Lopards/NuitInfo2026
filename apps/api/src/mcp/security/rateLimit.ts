export interface RateLimitRule {
  /** Maximum number of hits allowed inside one window. */
  limit: number;
  /** Window length in milliseconds. */
  windowMs: number;
}

export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface RateLimiter {
  hit(key: string): RateLimitDecision;
}

interface Bucket {
  startedAt: number;
  count: number;
}

const MAX_TRACKED_KEYS = 10_000;

/**
 * Fixed-window, in-memory limiter. Each server instance counts on its own:
 * good enough to stop a runaway agent, documented as such in docs/mcp/README.md.
 */
export function createRateLimiter(rule: RateLimitRule, now: () => number = Date.now): RateLimiter {
  const buckets = new Map<string, Bucket>();

  function prune(at: number): void {
    for (const [key, bucket] of buckets) {
      if (at - bucket.startedAt >= rule.windowMs) buckets.delete(key);
    }
    if (buckets.size >= MAX_TRACKED_KEYS) buckets.clear();
  }

  return {
    hit(key) {
      const at = now();
      let bucket = buckets.get(key);
      if (!bucket || at - bucket.startedAt >= rule.windowMs) {
        if (!bucket && buckets.size >= MAX_TRACKED_KEYS) prune(at);
        bucket = { startedAt: at, count: 0 };
        buckets.set(key, bucket);
      }
      bucket.count += 1;
      const allowed = bucket.count <= rule.limit;
      const retryAfterMs = bucket.startedAt + rule.windowMs - at;
      return {
        allowed,
        remaining: Math.max(0, rule.limit - bucket.count),
        retryAfterSeconds: allowed ? 0 : Math.max(1, Math.ceil(retryAfterMs / 1000)),
      };
    },
  };
}
