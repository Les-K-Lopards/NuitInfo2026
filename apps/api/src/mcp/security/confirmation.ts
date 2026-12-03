import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Stateless two-step confirmation for clients that cannot show an elicitation form.
 * The first call returns a short code bound to the exact payload, the caller and a time window;
 * the second call must repeat the same payload with that code. Nothing is stored server-side,
 * so it works across serverless instances.
 */

const WINDOW_MS = 10 * 60 * 1000;
const CODE_LENGTH = 6;
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export interface ConfirmationCodec {
  mint(subject: string, payload: unknown): string;
  verify(subject: string, payload: unknown, code: string): boolean;
  readonly validityMinutes: number;
}

/** JSON with sorted keys, so the same payload always signs the same way. */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, entry]) => entry !== undefined)
      .sort(([a], [b]) => a.localeCompare(b, 'en'))
      .map(([key, entry]) => `${JSON.stringify(key)}:${canonicalJson(entry)}`);
    return `{${entries.join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

export function createConfirmationCodec(secret: string, now: () => number = Date.now): ConfirmationCodec {
  if (secret.length < 16) throw new Error('confirmation secret must be at least 16 characters');

  function codeFor(subject: string, payload: unknown, window: number): string {
    const mac = createHmac('sha256', secret).update(`${window}|${subject}|${canonicalJson(payload)}`).digest();
    return Array.from(mac.subarray(0, CODE_LENGTH), (byte) => ALPHABET[byte % ALPHABET.length]).join('');
  }

  function sameCode(expected: string, received: string): boolean {
    const a = Buffer.from(expected);
    const b = Buffer.from(received);
    return a.length === b.length && timingSafeEqual(a, b);
  }

  return {
    validityMinutes: WINDOW_MS / 60_000,
    mint(subject, payload) {
      return codeFor(subject, payload, Math.floor(now() / WINDOW_MS));
    },
    verify(subject, payload, code) {
      const received = code.trim().toUpperCase();
      const current = Math.floor(now() / WINDOW_MS);
      return [current, current - 1].some((window) => sameCode(codeFor(subject, payload, window), received));
    },
  };
}
