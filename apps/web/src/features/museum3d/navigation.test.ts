import { describe, expect, it } from 'vitest';
import { guidedStops, moveVisitor } from './navigation';

describe('déplacements dans les galeries', () => {
  it.each([
    ['ArrowUp', 0, -0.45], ['w', 0, -0.45], ['Z', 0, -0.45],
    ['ArrowDown', 0, 0.45], ['s', 0, 0.45], ['ArrowRight', 0.45, 0],
    ['d', 0.45, 0], ['ArrowLeft', -0.45, 0], ['a', -0.45, 0], ['q', -0.45, 0],
  ] as const)('déplace avec %s', (key, x, z) => {
    expect(moveVisitor({ x: 0, z: 0 }, key)).toEqual({ x, z });
  });

  it.each([
    [0, -28.5, 'w'], [0, 9.6, 's'], [11.4, 0, 'd'],
    [5, -4.5, 'w'], [5, 4.6, 's'], [2.7, -5.5, 'd'],
  ] as const)('respecte le bord en %s,%s', (x, z, key) => {
    const position = { x, z };
    expect(moveVisitor(position, key)).toBe(position);
  });

  it.each([0, -11, -22])('entre dans la galerie de centre %s', (z) => {
    expect(moveVisitor({ x: 2.8, z }, 'd')).toEqual({ x: 3.25, z });
  });

  it('laisse Tab déplacer le focus', () => {
    expect(moveVisitor({ x: 0, z: 8 }, 'Tab')).toBeUndefined();
  });

  it('conserve les étapes disponibles dans leur ordre de visite', () => {
    expect(guidedStops(['b', 'c', 'a', 'b'], ['a', 'b'])).toEqual(['b', 'a']);
    expect(guidedStops([], ['a'])).toEqual([]);
  });
});
