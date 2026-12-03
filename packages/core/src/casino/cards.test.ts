import { describe, expect, it } from 'vitest';
import { createRng, rngFromSource } from '../shared/rng';
import {
  addToCollection,
  BASE_RATES,
  boosterRates,
  buildDeck,
  CARDS,
  chanceAtLeastOne,
  completedRooms,
  openBooster,
  RARITIES,
  rarityOf,
} from './cards';
import { CATALOG, makeExhibit } from './test-fixtures';

const quiz = { question: 'Q ?', choices: ['a', 'b'], answerIndex: 0, explanation: 'e' };
const deck = buildDeck(CATALOG);
const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

describe('rareté', () => {
  it.each([
    ['legendaire', { happyAccident: true, era: 'future' as const }],
    ['epique', { era: 'future' as const }],
    ['rare', { era: 'archive' as const, quiz }],
    ['commune', { era: 'archive' as const }],
  ])('%s', (rarity, exhibit) => {
    expect(rarityOf(exhibit)).toBe(rarity);
  });

  it('construit une carte par œuvre', () => {
    expect(deck).toHaveLength(CATALOG.length);
    expect(deck[0]).toMatchObject({ id: 'carte-crispr', exhibitId: 'crispr', roomId: 'sante-vivant', rarity: 'commune' });
  });
});

describe('taux affichés', () => {
  it('reprend les taux nominaux quand toutes les raretés existent', () => {
    const full = buildDeck([...CATALOG, makeExhibit('q', 'espace', { quiz })]);
    expect(boosterRates(full)).toEqual(BASE_RATES);
  });

  it('renormalise sans les raretés absentes, et somme à 1', () => {
    const rates = boosterRates(deck);
    expect(rates.rare).toBe(0);
    expect(sum(RARITIES.map((r) => rates[r]))).toBeCloseTo(1, 12);
    expect(rates.commune / rates.epique).toBeCloseTo(BASE_RATES.commune / BASE_RATES.epique, 12);
  });

  it('donne des taux nuls pour un paquet vide', () => {
    expect(sum(Object.values(boosterRates([])))).toBe(0);
  });

  it('calcule la chance d’au moins une carte par booster', () => {
    expect(chanceAtLeastOne(0.5, 2)).toBe(0.75);
    expect(chanceAtLeastOne(0)).toBe(0);
  });

  it('les fréquences observées collent aux taux affichés', () => {
    const rng = createRng(77);
    const rates = boosterRates(deck);
    const counts = { commune: 0, rare: 0, epique: 0, legendaire: 0 };
    const boosters = 3_000;
    for (let i = 0; i < boosters; i += 1) {
      for (const card of openBooster(deck, rng)) {
        counts[card.rarity] += 1;
      }
    }
    for (const rarity of RARITIES) {
      expect(counts[rarity] / (boosters * CARDS.boosterSize)).toBeCloseTo(rates[rarity], 1);
    }
  });
});

describe('boosters et collection', () => {
  it('ouvre un booster de la bonne taille, vide si le paquet est vide', () => {
    expect(openBooster(deck, createRng(1))).toHaveLength(CARDS.boosterSize);
    expect(openBooster([], createRng(1))).toEqual([]);
  });

  it('sépare nouveautés et doublons, et rembourse les doublons', () => {
    const card = deck[0];
    const result = addToCollection(deck, {}, [card, card, deck[1]]);
    expect(result.newCards).toEqual([card, deck[1]]);
    expect(result.duplicates).toEqual([card]);
    expect(result.refund).toBe(CARDS.duplicateRefund);
    expect(result.collection).toEqual({ [card.id]: 2, [deck[1].id]: 1 });
  });

  it('déclenche le jackpot une seule fois, quand une salle est complétée', () => {
    const space = deck.filter((c) => c.roomId === 'espace');
    const first = addToCollection(deck, {}, space.slice(0, 1));
    expect(first.jackpots).toEqual([]);
    const second = addToCollection(deck, first.collection, space.slice(1));
    expect(second.jackpots).toEqual(['espace']);
    expect(addToCollection(deck, second.collection, space).jackpots).toEqual([]);
    expect(completedRooms(deck, second.collection)).toEqual(['espace']);
  });

  it('ne vise jamais une rareté absente, même avec un tirage proche de 1', () => {
    const commonsOnly = buildDeck([makeExhibit('x', 'espace'), makeExhibit('y', 'espace')]);
    const cards = openBooster(commonsOnly, rngFromSource(() => 0.999_999_9));
    expect(cards.map((c) => c.rarity)).toEqual(['commune', 'commune', 'commune']);
  });

  it('tire bien dans la rareté choisie', () => {
    const legendary = openBooster(deck, rngFromSource(() => 0.999));
    expect(legendary.every((c) => c.rarity === 'legendaire')).toBe(true);
  });
});
