import { describe, expect, it } from 'vitest';
import {
  bareWord,
  coefficientOfVariation,
  countOf,
  endsWithPunctuation,
  excerpt,
  hasLetterStretch,
  mean,
  normalize,
  round1,
  sentences,
  startsUpper,
  words,
} from './text';

describe('text helpers', () => {
  it('normalise apostrophes, espaces insécables et casse', () => {
    expect(normalize('L’Été arrive !')).toBe("l'été arrive !");
  });

  it('découpe les mots et nettoie la ponctuation de bord', () => {
    expect(words('  un   deux\ntrois ')).toEqual(['un', 'deux', 'trois']);
    expect(bareWord('« Bonjour,')).toBe('Bonjour');
    expect(bareWord("aujourd'hui!")).toBe("aujourd'hui");
    expect(bareWord('...')).toBe('');
    expect(bareWord('20h')).toBe('20h');
  });

  it('découpe les phrases sans phrase vide', () => {
    expect(sentences('Oui ?! Non. Peut-être… bof')).toEqual(['Oui', 'Non', 'Peut-être', 'bof']);
    expect(sentences('   ')).toEqual([]);
  });

  it('calcule moyenne et coefficient de variation', () => {
    expect(mean([])).toBe(0);
    expect(mean([2, 4])).toBe(3);
    expect(coefficientOfVariation([5])).toBe(0);
    expect(coefficientOfVariation([0, 0])).toBe(0);
    expect(coefficientOfVariation([2, 4])).toBeCloseTo(1 / 3);
  });

  it('compte les occurrences', () => {
    expect(countOf('a—b—c', '—')).toBe(2);
    expect(countOf('abc', '')).toBe(0);
    expect(countOf('aaaa', 'aa')).toBe(2);
  });

  it.each([
    ['court', 0, 'court'],
    ['x'.repeat(100), 50, '…' + 'x'.repeat(60) + '…'],
    ['y'.repeat(100), 0, 'y'.repeat(60) + '…'],
    ['z'.repeat(100), 99, '…' + 'z'.repeat(60)],
    ['w'.repeat(100), -5, 'w'.repeat(60) + '…'],
  ])('cite un extrait lisible (%#)', (text, index, expected) => {
    expect(excerpt(text, index)).toBe(expected);
  });

  it.each([
    ['nooon', true],
    ['NOOon', true],
    ['bonjour', false],
    ['...!!!', false],
  ])('repère les lettres étirées dans « %s »', (text, expected) => {
    expect(hasLetterStretch(text)).toBe(expected);
  });

  it('vérifie majuscule initiale et ponctuation finale', () => {
    expect(startsUpper('  Bonjour')).toBe(true);
    expect(startsUpper('bonjour')).toBe(false);
    expect(endsWithPunctuation('fin. ')).toBe(true);
    expect(endsWithPunctuation('fin')).toBe(false);
  });

  it('arrondit au dixième', () => {
    expect(round1(1.26)).toBeCloseTo(1.3, 5);
  });
});
