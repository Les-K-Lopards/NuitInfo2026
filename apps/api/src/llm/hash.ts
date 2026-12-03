import { createHash } from 'node:crypto';

const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

/** FNV-1a 32-bit hash: fast, stable, used to seed deterministic mocks (not for security). */
export function stableSeed(text: string): number {
  let hash = FNV_OFFSET;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, FNV_PRIME);
  }
  return hash >>> 0;
}

/** Picks an item deterministically from a seed (same seed, same item). */
export function pickBySeed<T>(items: readonly T[], seed: number): T {
  const item = items[seed % items.length];
  if (item === undefined) {
    throw new RangeError('pickBySeed: liste vide');
  }
  return item;
}

/** SHA-256 hex digest, used for cache keys. */
export function sha256(text: string): string {
  return createHash('sha256').update(text).digest('hex');
}
