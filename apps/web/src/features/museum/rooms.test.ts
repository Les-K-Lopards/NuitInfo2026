import { describe, expect, it } from 'vitest';
import { countLabel, neighboursOf, roomSummary, yearSpan } from './rooms';

const years = (...values: number[]) => values.map((year) => ({ year }));
const list = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

describe('signalétique des salles', () => {
  it.each([
    [[], ''],
    [years(2020), 'en 2020'],
    [years(2041, 2006, 2015), 'de 2006 à 2041'],
  ])('yearSpan(%j) → « %s »', (items, expected) => {
    expect(yearSpan(items)).toBe(expected);
  });

  it.each([
    [[], 'aucune œuvre pour l’instant'],
    [years(2020), '1 œuvre, en 2020'],
    [years(2006, 2041), '2 œuvres, de 2006 à 2041'],
  ])('roomSummary(%j) → « %s »', (items, expected) => {
    expect(roomSummary(items)).toBe(expected);
    expect(expected.startsWith(countLabel(items.length))).toBe(true);
  });

  it.each([
    ['a', { position: 1, previous: undefined, next: { id: 'b' } }],
    ['b', { position: 2, previous: { id: 'a' }, next: { id: 'c' } }],
    ['c', { position: 3, previous: { id: 'b' }, next: undefined }],
    ['z', { position: 0 }],
  ])('neighboursOf(%s)', (id, expected) => {
    expect(neighboursOf(list, id)).toEqual(expected);
  });
});
