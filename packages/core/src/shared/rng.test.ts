import { describe, expect, it } from 'vitest';
import { createRng, rngFromSource, shuffle } from './rng';

const SAMPLES = 2_000;

function draw<T>(count: number, f: () => T): T[] {
  return Array.from({ length: count }, f);
}

describe('createRng', () => {
  it('est reproductible avec une graine', () => {
    const a = createRng(42);
    const b = createRng(42);
    expect(draw(20, () => a.next())).toEqual(draw(20, () => b.next()));
  });

  it('diffère selon la graine', () => {
    expect(createRng(1).next()).not.toBe(createRng(2).next());
  });

  it.each([
    ['avec graine', createRng(7)],
    ['sans graine (crypto)', createRng()],
  ])('next() reste dans [0, 1) %s', (_label, rng) => {
    for (const value of draw(SAMPLES, () => rng.next())) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('int() couvre les deux bornes incluses et rien d’autre', () => {
    const rng = createRng(3);
    const values = new Set(draw(SAMPLES, () => rng.int(1, 6)));
    expect([...values].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('int() accepte des bornes inversées ou décimales', () => {
    const rng = createRng(4);
    for (const value of draw(200, () => rng.int(5.5, 2.2))) {
      expect(value).toBeGreaterThanOrEqual(3);
      expect(value).toBeLessThanOrEqual(5);
    }
  });

  it('pick() tire un élément de la liste et refuse une liste vide', () => {
    const rng = createRng(5);
    const items = ['rouge', 'noir', 'vert'] as const;
    expect(items).toContain(rng.pick(items));
    expect(() => rng.pick([])).toThrow(RangeError);
  });

  it('rngFromSource utilise la source fournie', () => {
    const rng = rngFromSource(() => 0.999);
    expect(rng.int(0, 9)).toBe(9);
    expect(rng.pick(['a', 'b'])).toBe('b');
  });
});

describe('shuffle', () => {
  it('renvoie une permutation sans modifier l’original', () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8];
    const mixed = shuffle(items, createRng(9));
    expect(items).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect([...mixed].sort((a, b) => a - b)).toEqual(items);
    expect(mixed).not.toEqual(items);
  });
});
