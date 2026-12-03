import { afterEach, describe, expect, it } from 'vitest';
import { memoryIndex, useVisitStore } from './visitStore';

const store = () => useVisitStore.getState();

afterEach(() => {
  store().reset();
});

describe('useVisitStore', () => {
  it('ne compte une visite et une stabilisation qu’une fois', () => {
    expect(store().markVisited('a')).toBe(true);
    expect(store().markVisited('a')).toBe(false);
    expect(store().stabilize('b')).toBe(true);
    expect(store().stabilize('b')).toBe(false);
    expect(store().visited).toEqual(['a', 'b']);
    expect(store().stabilized).toEqual(['b']);
  });

  it('ajoute et retire un favori', () => {
    store().toggleFavorite('a');
    expect(store().favorites).toEqual(['a']);
    store().toggleFavorite('a');
    expect(store().favorites).toEqual([]);
  });
});

describe('memoryIndex', () => {
  it.each([
    [['a'], 4, 25],
    [['a', 'b', 'c'], 3, 100],
    [['a', 'b'], 1, 100],
    [[], 0, 0],
  ])('%o sur %i œuvres → %i %%', (stabilized, total, expected) => {
    expect(memoryIndex(stabilized, total)).toBe(expected);
  });
});
