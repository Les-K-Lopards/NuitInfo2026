import { createHash, timingSafeEqual } from 'node:crypto';

import type { AuthInfo } from '@modelcontextprotocol/server';

/** Scope granted to every write token: it only allows proposing a memory to the guestbook. */
export const WRITE_SCOPE = 'memories:propose';

const MIN_TOKEN_LENGTH = 16;
const MAX_TOKEN_LENGTH = 256;

export interface WriteToken {
  clientId: string;
  digest: Buffer;
}

function digest(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

/**
 * Reads `MCP_WRITE_TOKENS` entries (already split on commas by env.ts): `name=token` or a bare `token`.
 * Tokens shorter than 16 characters are ignored, so a typo never opens the write tool.
 * Only SHA-256 digests are kept in memory.
 */
export function parseWriteTokens(entries: readonly string[]): WriteToken[] {
  const tokens: WriteToken[] = [];
  for (const [index, entry] of entries.entries()) {
    const trimmed = entry.trim();
    const separator = trimmed.indexOf('=');
    const name = separator > 0 ? trimmed.slice(0, separator).trim() : `token-${index + 1}`;
    const token = separator > 0 ? trimmed.slice(separator + 1).trim() : trimmed;
    if (token.length >= MIN_TOKEN_LENGTH && token.length <= MAX_TOKEN_LENGTH) {
      tokens.push({ clientId: name, digest: digest(token) });
    }
  }
  return tokens;
}

export type BearerResult =
  | { kind: 'anonymous' }
  | { kind: 'invalid' }
  | { kind: 'valid'; authInfo: AuthInfo };

/**
 * Checks an `Authorization` header against the configured write tokens.
 * No header means an anonymous (read-only) caller; a header that does not match means `invalid`.
 * The comparison runs in constant time on fixed-length digests.
 */
export function verifyBearer(header: string | null | undefined, tokens: readonly WriteToken[]): BearerResult {
  if (!header) return { kind: 'anonymous' };
  const [scheme, value, ...rest] = header.trim().split(/\s+/);
  if (scheme?.toLowerCase() !== 'bearer' || !value || rest.length > 0 || value.length > MAX_TOKEN_LENGTH) {
    return { kind: 'invalid' };
  }
  const candidate = digest(value);
  const match = tokens.find((token) => timingSafeEqual(token.digest, candidate));
  if (!match) return { kind: 'invalid' };
  return { kind: 'valid', authInfo: { token: value, clientId: match.clientId, scopes: [WRITE_SCOPE] } };
}

export function canWrite(authInfo: AuthInfo | undefined): authInfo is AuthInfo {
  return authInfo?.scopes.includes(WRITE_SCOPE) === true;
}
