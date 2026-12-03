import type { Context, MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { ZodType } from 'zod';

export interface ApiErrorBody {
  error: { code: string; message: string };
}

/** Error response of the API contract: `{ error: { code, message } }`, message in French. */
export function apiError(c: Context, status: ContentfulStatusCode, code: string, message: string): Response {
  return c.json<ApiErrorBody>({ error: { code, message } }, status);
}

/** Default JSON body cap of the AI and guestbook routes. */
export const MAX_BODY_BYTES = 16 * 1024;

/** Rejects bodies larger than `maxBytes` (streamed check, works without Content-Length). */
export function limitBody(maxBytes = MAX_BODY_BYTES): MiddlewareHandler {
  return bodyLimit({
    maxSize: maxBytes,
    onError: (c) =>
      apiError(c, 413, 'charge_trop_grande', `La requête est trop volumineuse (maximum ${maxBytes} octets).`),
  });
}

export type ParsedBody<T> = { ok: true; data: T } | { ok: false; response: Response };

/** Reads the JSON body and validates it with zod; never echoes the submitted values back. */
export async function parseJsonBody<T>(c: Context, schema: ZodType<T>): Promise<ParsedBody<T>> {
  let value: unknown;
  try {
    value = await c.req.json();
  } catch {
    return { ok: false, response: apiError(c, 400, 'json_invalide', "Le corps de la requête n'est pas un JSON valide.") };
  }
  const parsed = schema.safeParse(value);
  if (parsed.success) {
    return { ok: true, data: parsed.data };
  }
  const fields = [...new Set(parsed.error.issues.map((issue) => issue.path.join('.') || 'corps'))].slice(0, 5);
  return {
    ok: false,
    response: apiError(c, 400, 'requete_invalide', `Requête invalide : vérifiez ${fields.join(', ')}.`),
  };
}

/** Client IP as seen by the platform proxy (first `X-Forwarded-For` hop, then `X-Real-IP`). */
export function clientIp(c: Context): string {
  const forwarded = c.req.header('x-forwarded-for')?.split(',')[0]?.trim();
  if (forwarded) {
    return forwarded;
  }
  return c.req.header('x-real-ip')?.trim() || 'inconnu';
}

export interface RateLimitOptions {
  /** Requests allowed per window and per IP. */
  limit: number;
  windowMs: number;
  now?: () => number;
  /** Bound on tracked IPs (memory guard); the oldest windows are dropped first. */
  maxKeys?: number;
  keyOf?: (c: Context) => string;
}

/** Fixed-window rate limiter per IP, in memory (per server instance). */
export function rateLimit(options: RateLimitOptions): MiddlewareHandler {
  const now = options.now ?? Date.now;
  const maxKeys = options.maxKeys ?? 10_000;
  const keyOf = options.keyOf ?? clientIp;
  const windows = new Map<string, { count: number; resetAt: number }>();

  return async (c, next) => {
    const current = now();
    const key = keyOf(c);
    let entry = windows.get(key);
    if (!entry || entry.resetAt <= current) {
      windows.delete(key);
      for (const oldest of windows.keys()) {
        if (windows.size < maxKeys) {
          break;
        }
        windows.delete(oldest);
      }
      entry = { count: 0, resetAt: current + options.windowMs };
      windows.set(key, entry);
    }
    entry.count += 1;
    c.header('RateLimit-Limit', String(options.limit));
    c.header('RateLimit-Remaining', String(Math.max(0, options.limit - entry.count)));
    if (entry.count > options.limit) {
      c.header('Retry-After', String(Math.ceil((entry.resetAt - current) / 1000)));
      return apiError(c, 429, 'trop_de_requetes', 'Trop de requêtes : patientez un instant avant de réessayer.');
    }
    await next();
  };
}
