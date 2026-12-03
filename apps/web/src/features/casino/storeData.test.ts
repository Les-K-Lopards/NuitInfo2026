import { describe, expect, it } from 'vitest';
import { initialCasinoData, nextBluffProgress, restoreCasinoData, STORAGE_LIMITS } from './storeData';

const elo = { player: 1010, item: 990 };

describe('restoreCasinoData', () => {
  it.each([null, 'texte', 7])('repart de zéro sur une donnée illisible (%s)', (raw) => {
    expect(restoreCasinoData(raw)).toEqual(initialCasinoData());
  });

  it('garde un état valide intact', () => {
    const valid = {
      ...initialCasinoData(),
      balance: 42,
      vip: true,
      tourIds: ['a'],
      interests: { ia: 0.3 },
      visited: ['a'],
      bluff: { rating: 1100, itemRatings: { b1: 950 }, seen: ['b1'], history: [{ stake: 2 as const, correct: false }] },
      eggs: ['konami'],
      collection: { 'carte-a': 2 },
      jackpots: ['espace'],
    };
    expect(restoreCasinoData(valid)).toEqual(valid);
  });

  it('écarte les entrées invalides et borne les listes', () => {
    const restored = restoreCasinoData({
      interests: { ia: Number.NaN, climat: 1 },
      collection: ['x'],
      bluff: {
        itemRatings: [],
        seen: Array.from({ length: STORAGE_LIMITS.seen + 10 }, (_, i) => `b${i}`),
        history: [{ stake: 9, correct: true }, null, { stake: 2, correct: 'oui' }],
      },
    });
    expect(restored.interests).toEqual({ climat: 1 });
    expect(restored.collection).toEqual({});
    expect(restored.bluff.seen).toHaveLength(STORAGE_LIMITS.seen);
    expect(restored.bluff.history).toEqual([]);
  });
});

describe('collection relue', () => {
  it('ne garde que des nombres d’exemplaires entiers entre 1 et 99', () => {
    const restored = restoreCasinoData({ collection: { a: 2, b: -3, c: 1.5, d: 0, e: 1000, f: 'x' } });
    expect(restored.collection).toEqual({ a: 2 });
  });
});

describe('nextBluffProgress', () => {
  const start = initialCasinoData().bluff;

  it('note la carte, sa cote et l’historique, une seule fois dans « vues »', () => {
    const once = nextBluffProgress(start, { cardId: 'b1', stake: 2, correct: true, elo });
    const twice = nextBluffProgress(once, { cardId: 'b1', stake: 3, correct: false, elo });
    expect(twice).toMatchObject({ rating: elo.player, itemRatings: { b1: elo.item }, seen: ['b1'] });
    expect(twice.history).toHaveLength(2);
  });

  it('ne mémorise ni la cote ni la carte d’un bluff éphémère de l’IA', () => {
    const next = nextBluffProgress(start, { cardId: 'ia-x', stake: 1, correct: true, elo });
    expect(next).toMatchObject({ itemRatings: {}, seen: [], rating: elo.player });
  });
});
