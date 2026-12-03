import { describe, expect, it } from 'vitest';
import { createRng, rngFromSource } from '../shared/rng';
import type { WheelSegment } from './types';
import { pickWeightedIndex, spinWheel, wheelArcs } from './wheel';

const SEGMENTS: WheelSegment[] = [
  { roomId: 'espace', probability: 0.5, reason: 'a' },
  { roomId: 'climat-energie', probability: 0.25, reason: 'b' },
  { roomId: 'numerique-ia', probability: 0.25, reason: 'c' },
];

describe('wheelArcs', () => {
  it('découpe 360° proportionnellement aux probabilités', () => {
    expect(wheelArcs(SEGMENTS)).toEqual([
      { startDeg: 0, endDeg: 180 },
      { startDeg: 180, endDeg: 270 },
      { startDeg: 270, endDeg: 360 },
    ]);
  });

  it('partage équitablement si toutes les probabilités sont nulles', () => {
    const zero = SEGMENTS.map((s) => ({ ...s, probability: 0 }));
    expect(wheelArcs(zero).map((a) => a.endDeg)).toEqual([120, 240, 360]);
  });
});

describe('pickWeightedIndex', () => {
  it('respecte les fréquences attendues', () => {
    const rng = createRng(11);
    const counts = [0, 0, 0];
    const draws = 6_000;
    for (let i = 0; i < draws; i += 1) {
      counts[pickWeightedIndex([2, 1, 1], rng)] += 1;
    }
    expect(counts[0] / draws).toBeCloseTo(0.5, 1);
    expect(counts[1] / draws).toBeCloseTo(0.25, 1);
  });

  it.each([
    [[0, 0], 0.99, 1],
    [[-1, 3], 0, 1],
    [[1, 1], 0.5, 1],
    [[1, 1], 1, 1],
  ])('poids %j, tirage %d ⇒ indice %i (dernier recours compris)', (weights, draw, expected) => {
    expect(pickWeightedIndex(weights, rngFromSource(() => draw))).toBe(expected);
  });

  it('refuse une roue vide', () => {
    expect(() => pickWeightedIndex([], createRng(1))).toThrow(RangeError);
  });
});

describe('spinWheel', () => {
  it('s’arrête à l’intérieur du segment tiré, après plusieurs tours', () => {
    const rng = createRng(21);
    const arcs = wheelArcs(SEGMENTS);
    for (let i = 0; i < 50; i += 1) {
      const { index, segment, rotationDeg } = spinWheel(SEGMENTS, rng);
      expect(segment).toBe(SEGMENTS[index]);
      expect(rotationDeg).toBeGreaterThan(5 * 360);
      const landing = (360 - (rotationDeg % 360)) % 360;
      expect(landing).toBeGreaterThan(arcs[index].startDeg);
      expect(landing).toBeLessThan(arcs[index].endDeg);
    }
  });
});
