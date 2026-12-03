/**
 * Lancer de la Roue du Destin : tirage pondéré par les probabilités des segments, et angle final
 * cohérent avec le dessin (segment 0 commence à 0°, sens horaire, pointeur en haut).
 */
import type { Rng } from '../shared/rng';
import type { WheelSegment } from './types';

export interface WheelArc {
  startDeg: number;
  endDeg: number;
}

export interface SpinResult {
  index: number;
  segment: WheelSegment;
  /** Rotation totale à appliquer à la roue (tours complets + arrêt sur le segment tiré). */
  rotationDeg: number;
}

/** Arcs de chaque segment, proportionnels à sa probabilité. */
export function wheelArcs(segments: ReadonlyArray<Pick<WheelSegment, 'probability'>>): WheelArc[] {
  const total = segments.reduce((sum, s) => sum + s.probability, 0);
  let cursor = 0;
  return segments.map((s) => {
    const startDeg = cursor;
    cursor += total > 0 ? (s.probability / total) * 360 : 360 / segments.length;
    return { startDeg, endDeg: cursor };
  });
}

/** Indice tiré selon les probabilités (méthode de la roulette, littéralement). */
export function pickWeightedIndex(weights: readonly number[], rng: Rng): number {
  if (weights.length === 0) {
    throw new RangeError('Aucun segment à tirer');
  }
  const total = weights.reduce((sum, w) => sum + Math.max(0, w), 0);
  if (total <= 0) {
    return rng.int(0, weights.length - 1);
  }
  let target = rng.next() * total;
  for (let i = 0; i < weights.length; i += 1) {
    target -= Math.max(0, weights[i]);
    if (target < 0) {
      return i;
    }
  }
  return weights.length - 1;
}

const FULL_TURNS = 5;
/** Marge (en part de l'arc) pour ne jamais s'arrêter pile sur une frontière. */
const EDGE_MARGIN = 0.15;

export function spinWheel(segments: readonly WheelSegment[], rng: Rng): SpinResult {
  const index = pickWeightedIndex(
    segments.map((s) => s.probability),
    rng,
  );
  const arc = wheelArcs(segments)[index];
  const span = arc.endDeg - arc.startDeg;
  const landing = arc.startDeg + span * (EDGE_MARGIN + rng.next() * (1 - 2 * EDGE_MARGIN));
  return { index, segment: segments[index], rotationDeg: FULL_TURNS * 360 + (360 - landing) };
}
