import { createRng, type Rng } from '@mnemosyne/core/shared';

/**
 * Illustration générative et déterministe d'une œuvre : même id + même motif ⇒ même image.
 * Les couleurs sont des « tons » (0 à 3) traduits en tokens CSS : l'image suit les thèmes (contraste élevé compris).
 */

export const ILLUSTRATION_WIDTH = 320;
export const ILLUSTRATION_HEIGHT = 200;

export type Tone = 0 | 1 | 2 | 3;

interface ShapeBase {
  id: string;
  tone: Tone;
  opacity: number;
}
export interface CircleShape extends ShapeBase {
  kind: 'circle';
  cx: number;
  cy: number;
  r: number;
  filled: boolean;
}
export interface PathShape extends ShapeBase {
  kind: 'path';
  d: string;
  width: number;
}
export type Shape = CircleShape | PathShape;

export const MOTIF_FAMILIES = ['orbit', 'wave', 'helix', 'constellation', 'bloom', 'grid'] as const;
export type MotifFamily = (typeof MOTIF_FAMILIES)[number];

export interface Illustration {
  family: MotifFamily;
  shapes: Shape[];
}

/** Empreinte FNV-1a 32 bits d'une chaîne (graine stable, non cryptographique). */
export function hashString(value: string): number {
  let hash = 0x811c9dc5;
  for (const char of value) {
    hash ^= char.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash;
}

/** Famille graphique d'un motif : nom connu (ou préfixe « orbit-… »), sinon choisie par l'empreinte. */
export function motifFamily(motif: string): MotifFamily {
  const key = motif.trim().toLowerCase();
  const known = MOTIF_FAMILIES.find((family) => key === family || key.startsWith(`${family}-`));
  return known ?? MOTIF_FAMILIES[hashString(key) % MOTIF_FAMILIES.length] ?? 'orbit';
}

const round = (value: number) => Math.round(value * 10) / 10;
const tone = (rng: Rng): Tone => rng.int(0, 3) as Tone;
const opacity = (rng: Rng, min = 0.35) => round(min + rng.next() * (1 - min));

function orbit(rng: Rng): Shape[] {
  const cx = rng.int(110, 210);
  const cy = rng.int(80, 120);
  const rings = rng.int(3, 5);
  return Array.from({ length: rings }, (_, ring): Shape[] => {
    const r = 24 + ring * rng.int(16, 22);
    const angle = rng.next() * Math.PI * 2;
    return [
      {
        id: `ring-${ring}`,
        kind: 'circle',
        cx,
        cy,
        r,
        filled: false,
        tone: tone(rng),
        opacity: opacity(rng),
      },
      {
        id: `planet-${ring}`,
        kind: 'circle',
        cx: round(cx + Math.cos(angle) * r),
        cy: round(cy + Math.sin(angle) * r),
        r: rng.int(3, 8),
        filled: true,
        tone: tone(rng),
        opacity: 1,
      },
    ];
  })
    .flat()
    .concat({
      id: 'star',
      kind: 'circle',
      cx,
      cy,
      r: rng.int(10, 18),
      filled: true,
      tone: 0,
      opacity: 1,
    });
}

/** Tracé sinusoïdal sur toute la largeur. */
export function sinePath(
  baseline: number,
  amplitude: number,
  period: number,
  phase: number,
  samples = 32,
): string {
  const points = Array.from({ length: samples + 1 }, (_, i) => {
    const x = (i * ILLUSTRATION_WIDTH) / samples;
    return `${round(x)} ${round(baseline + Math.sin((x / period) * Math.PI * 2 + phase) * amplitude)}`;
  });
  return `M ${points.join(' L ')}`;
}

function wave(rng: Rng): Shape[] {
  const count = rng.int(4, 7);
  return Array.from({ length: count }, (_, i) => ({
    id: `wave-${i}`,
    kind: 'path' as const,
    d: sinePath(40 + (i * 130) / count, rng.int(8, 26), rng.int(50, 110), rng.next() * Math.PI * 2),
    width: rng.int(2, 5),
    tone: tone(rng),
    opacity: opacity(rng),
  }));
}

function helix(rng: Rng): Shape[] {
  const amplitude = rng.int(30, 60);
  const period = rng.int(90, 150);
  const strand = (shift: number) => sinePath(100, amplitude, period, shift, 40);
  const rungs = Array.from({ length: 12 }, (_, i): Shape => {
    const x = round(((i + 0.5) * ILLUSTRATION_WIDTH) / 12);
    const y = Math.sin((x / period) * Math.PI * 2) * amplitude;
    return {
      id: `rung-${i}`,
      kind: 'path',
      d: `M ${x} ${round(100 + y)} L ${x} ${round(100 - y)}`,
      width: 2,
      tone: 2,
      opacity: 0.6,
    };
  });
  return [
    ...rungs,
    { id: 'strand-a', kind: 'path', d: strand(0), width: 4, tone: 0, opacity: 1 },
    { id: 'strand-b', kind: 'path', d: strand(Math.PI), width: 4, tone: 1, opacity: 1 },
  ];
}

function constellation(rng: Rng): Shape[] {
  const stars = Array.from({ length: rng.int(7, 11) }, (_, i) => ({
    id: `star-${i}`,
    kind: 'circle' as const,
    cx: rng.int(20, ILLUSTRATION_WIDTH - 20),
    cy: rng.int(20, ILLUSTRATION_HEIGHT - 20),
    r: rng.int(2, 6),
    filled: true,
    tone: tone(rng),
    opacity: 1,
  }));
  const ordered = [...stars].sort((a, b) => a.cx - b.cx);
  const links = ordered.slice(1).map((star, i): Shape => {
    const from = ordered[i] ?? star;
    return {
      id: `link-${i}`,
      kind: 'path',
      d: `M ${from.cx} ${from.cy} L ${star.cx} ${star.cy}`,
      width: 1,
      tone: 2,
      opacity: 0.5,
    };
  });
  return [...links, ...stars];
}

function bloom(rng: Rng): Shape[] {
  const petals = rng.int(6, 12);
  const length = rng.int(55, 85);
  const width = rng.int(14, 26);
  const petalTone = tone(rng);
  return [
    ...Array.from({ length: petals }, (_, i): Shape => {
      const angle = (i / petals) * Math.PI * 2;
      const tip = {
        x: round(160 + Math.cos(angle) * length),
        y: round(100 + Math.sin(angle) * length),
      };
      const side = {
        x: round(Math.cos(angle + Math.PI / 2) * width),
        y: round(Math.sin(angle + Math.PI / 2) * width),
      };
      return {
        id: `petal-${i}`,
        kind: 'path',
        d: `M 160 100 Q ${round(160 + (tip.x - 160) / 2 + side.x)} ${round(100 + (tip.y - 100) / 2 + side.y)} ${tip.x} ${tip.y} Q ${round(160 + (tip.x - 160) / 2 - side.x)} ${round(100 + (tip.y - 100) / 2 - side.y)} 160 100`,
        width: 2,
        tone: petalTone,
        opacity: opacity(rng, 0.5),
      };
    }),
    {
      id: 'heart',
      kind: 'circle',
      cx: 160,
      cy: 100,
      r: rng.int(8, 14),
      filled: true,
      tone: 0,
      opacity: 1,
    },
  ];
}

function grid(rng: Rng): Shape[] {
  const step = rng.int(22, 34);
  const columns = Math.floor(ILLUSTRATION_WIDTH / step);
  const rows = Math.floor(ILLUSTRATION_HEIGHT / step);
  return Array.from({ length: columns * rows }, (_, i): Shape => {
    const column = i % columns;
    const row = Math.floor(i / columns);
    return {
      id: `dot-${column}-${row}`,
      kind: 'circle',
      cx: round(step / 2 + column * step),
      cy: round(step / 2 + row * step),
      r: rng.int(1, Math.floor(step / 3)),
      filled: rng.next() > 0.25,
      tone: tone(rng),
      opacity: opacity(rng),
    };
  });
}

const GENERATORS: Record<MotifFamily, (rng: Rng) => Shape[]> = {
  orbit,
  wave,
  helix,
  constellation,
  bloom,
  grid,
};

export function buildIllustration(exhibitId: string, motif: string): Illustration {
  const family = motifFamily(motif);
  const rng = createRng(hashString(`${exhibitId}:${motif}`));
  return { family, shapes: GENERATORS[family](rng) };
}
