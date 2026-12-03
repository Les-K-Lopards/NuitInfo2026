import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/rng';
import {
  allowedStakes,
  brierScore,
  calibrationReport,
  CONFIDENCE_BY_STAKE,
  difficultyFor,
  drawBluffCard,
  ELO,
  expectedScore,
  PAYOUT_TABLE,
  resolveBet,
  STAKES,
  updateElo,
  type DrawInput,
  type Stake,
} from './bluff';
import { CATALOG, makeBluff } from './test-fixtures';

const BLUFFS = [makeBluff('b1', { relatedExhibitId: 'crispr' }), makeBluff('b2')];

function drawInput(overrides: Partial<DrawInput> = {}): DrawInput {
  return { exhibits: CATALOG, bluffs: BLUFFS, playerRating: ELO.initial, itemRatings: {}, seen: [], ...overrides };
}

describe('drawBluffCard', () => {
  it('tire des archives réelles et des bluffs, jamais une œuvre du futur', () => {
    const rng = createRng(5);
    const futureIds = new Set(CATALOG.filter((e) => e.era === 'future').map((e) => e.id));
    const truths = new Set<string>();
    for (let i = 0; i < 100; i += 1) {
      const card = drawBluffCard(drawInput(), rng);
      expect(futureIds.has(card?.id ?? '')).toBe(false);
      truths.add(card?.truth ?? '');
    }
    expect(truths).toEqual(new Set(['vrai', 'bluff']));
  });

  it('expose la source de la vraie carte et l’œuvre détournée par le bluff', () => {
    const real = drawBluffCard(drawInput({ bluffs: [], exhibits: CATALOG.slice(0, 1) }), createRng(1));
    expect(real).toMatchObject({ truth: 'vrai', exhibitId: 'crispr', sources: CATALOG[0].sources });
    const fake = drawBluffCard(drawInput({ exhibits: [], bluffs: BLUFFS.slice(0, 1) }), createRng(1));
    expect(fake).toMatchObject({ truth: 'bluff', exhibitId: 'crispr', explanation: 'Démenti b1', sources: [] });
  });

  it('évite les cartes déjà vues, puis recycle quand tout est vu', () => {
    const rng = createRng(8);
    expect(drawBluffCard(drawInput({ exhibits: [], seen: ['b1'] }), rng)?.id).toBe('b2');
    expect(['b1', 'b2']).toContain(drawBluffCard(drawInput({ exhibits: [], seen: ['b1', 'b2'] }), rng)?.id);
  });

  it('préfère les cartes de cote proche du joueur', () => {
    const rng = createRng(13);
    const itemRatings = { b1: 1600, b2: 1000 };
    const picks = Array.from({ length: 200 }, () => drawBluffCard(drawInput({ exhibits: [], itemRatings }), rng)?.id);
    expect(picks.filter((id) => id === 'b2').length).toBeGreaterThan(150);
  });

  it('ne renvoie rien sans aucune carte', () => {
    expect(drawBluffCard(drawInput({ exhibits: [], bluffs: [] }), createRng(1))).toBeUndefined();
  });
});

describe('Elo', () => {
  it.each([
    [900, 'facile'],
    [1000, 'moyen'],
    [1100, 'moyen'],
    [1200, 'difficile'],
  ] as const)('cote %i ⇒ bluff %s', (rating, difficulty) => {
    expect(difficultyFor(rating)).toBe(difficulty);
  });

  it('donne 50 % à cotes égales', () => {
    expect(expectedScore(1200, 1200)).toBe(0.5);
  });

  it('fait monter le joueur qui réussit et la carte qui le piège, à somme nulle', () => {
    const win = updateElo(1000, 1000, true);
    expect(win.player).toBe(1000 + ELO.k / 2);
    expect(win.item).toBe(1000 - ELO.k / 2);
    const loss = updateElo(1000, 1000, false);
    expect(loss.player + loss.item).toBe(2000);
    expect(loss.item).toBeGreaterThan(1000);
  });
});

describe('mise et score de Brier', () => {
  it('calcule le score de Brier', () => {
    expect(brierScore(0.75, true)).toBeCloseTo(0.0625, 10);
    expect(brierScore(0.75, false)).toBeCloseTo(0.5625, 10);
  });

  const expectedGain = (belief: number, stake: Stake) =>
    belief * PAYOUT_TABLE[stake - 1].win + (1 - belief) * PAYOUT_TABLE[stake - 1].lose;

  it('est une règle propre : annoncer sa vraie confiance est strictement le meilleur choix', () => {
    for (const honest of STAKES) {
      const belief = CONFIDENCE_BY_STAKE[honest];
      for (const other of STAKES.filter((stake) => stake !== honest)) {
        expect(expectedGain(belief, honest)).toBeGreaterThan(expectedGain(belief, other));
      }
      expect(expectedGain(belief, honest)).toBeGreaterThan(0);
    }
  });

  it('reste proche du score de Brier (20 × (0,25 − Brier), à 4 jetons près)', () => {
    for (const row of PAYOUT_TABLE) {
      expect(Math.abs(row.win - 20 * (0.25 - brierScore(row.confidence, true)))).toBeLessThan(4);
      expect(Math.abs(row.lose - 20 * (0.25 - brierScore(row.confidence, false)))).toBeLessThan(4);
    }
  });

  it('résout un pari', () => {
    expect(resolveBet({ truth: 'bluff' }, 'bluff', 3)).toEqual({ correct: true, confidence: 0.75, brier: 0.0625, chips: 4 });
    expect(resolveBet({ truth: 'vrai' }, 'bluff', 5)).toMatchObject({ correct: false, chips: -17 });
  });

  it.each([
    [0, []],
    [1, [1]],
    [6, [1, 2, 3]],
    [17, [1, 2, 3, 4, 5]],
  ])('avec %i jetons, mises autorisées %j', (balance, stakes) => {
    expect(allowedStakes(balance)).toEqual(stakes);
  });
});

describe('calibrationReport', () => {
  const rounds = (stake: Stake, hits: number, misses: number) => [
    ...Array.from({ length: hits }, () => ({ stake, correct: true })),
    ...Array.from({ length: misses }, () => ({ stake, correct: false })),
  ];

  it.each([
    ['pas-assez', rounds(5, 2, 0)],
    ['surconfiant', rounds(5, 3, 3)],
    ['prudent', rounds(1, 6, 0)],
    ['calibre', rounds(3, 6, 2)],
  ] as const)('verdict %s', (verdict, history) => {
    expect(calibrationReport(history).verdict).toBe(verdict);
  });

  it('regroupe par mise et moyenne le score de Brier', () => {
    const report = calibrationReport([...rounds(2, 1, 1), ...rounds(4, 2, 0)]);
    expect(report.rounds).toBe(4);
    expect(report.buckets).toEqual([
      { stake: 2, confidence: 0.65, count: 2, hitRate: 0.5 },
      { stake: 4, confidence: 0.85, count: 2, hitRate: 1 },
    ]);
    const expectedBrier = (0.35 ** 2 + 0.65 ** 2 + 2 * 0.15 ** 2) / 4;
    expect(report.meanBrier).toBeCloseTo(expectedBrier, 10);
  });

  it('gère un historique vide', () => {
    expect(calibrationReport([])).toEqual({ rounds: 0, meanBrier: 0, buckets: [], verdict: 'pas-assez' });
  });
});
