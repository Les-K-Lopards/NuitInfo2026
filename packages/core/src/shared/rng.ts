/**
 * Seule source d'aléatoire du dépôt : le générateur natif de `Math` est interdit (règles Sonar du projet).
 *
 * - Sans graine : `crypto.getRandomValues` (Web Crypto, disponible dans les navigateurs et Node ≥ 19).
 * - Avec graine : mulberry32, rapide et reproductible, pour les tests et les tirages rejouables.
 */
export interface Rng {
  /** Nombre dans [0, 1). */
  next(): number;
  /** Entier dans [min, max], bornes incluses. */
  int(min: number, max: number): number;
  /** Élément tiré uniformément ; lève une erreur si la liste est vide. */
  pick<T>(items: readonly T[]): T;
}

const UINT32_RANGE = 0x1_0000_0000;

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / UINT32_RANGE;
  };
}

function cryptoSource(): () => number {
  const buffer = new Uint32Array(1);
  return () => {
    globalThis.crypto.getRandomValues(buffer);
    return buffer[0] / UINT32_RANGE;
  };
}

/** Construit un `Rng` à partir d'une source uniforme sur [0, 1). */
export function rngFromSource(source: () => number): Rng {
  return {
    next: source,
    int(min: number, max: number): number {
      const low = Math.ceil(Math.min(min, max));
      const high = Math.floor(Math.max(min, max));
      return low + Math.floor(source() * (high - low + 1));
    },
    pick<T>(items: readonly T[]): T {
      if (items.length === 0) {
        throw new RangeError('pick() sur une liste vide');
      }
      return items[Math.floor(source() * items.length)];
    },
  };
}

export function createRng(seed?: number): Rng {
  return rngFromSource(seed === undefined ? cryptoSource() : mulberry32(seed));
}

/** Copie mélangée (Fisher–Yates) ; la liste d'origine n'est pas modifiée. */
export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = rng.int(0, i);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
