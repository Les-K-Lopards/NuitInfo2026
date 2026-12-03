import { describe, expect, it } from 'vitest';
import {
  applyChipEvent,
  CHIP_LIMITS,
  claimLearningReward,
  createLedger,
  LEARNING_REWARDS,
  recordChipEvent,
  restoreLedger,
  type ChipLedger,
} from './chips';
import type { ChipEvent } from './types';

const NOON = Date.UTC(2026, 11, 3, 12);
const NEXT_DAY = Date.UTC(2026, 11, 4, 12);

function event(type: ChipEvent['type'], amount: number): ChipEvent {
  return { type, amount, reason: 'test', at: NOON };
}

describe('applyChipEvent', () => {
  it.each([
    ['earn', 10, 15],
    ['bonus', 10, 15],
    ['payout', 10, 15],
    ['bet', 3, 2],
  ] as const)('%s de %i sur 5 donne %i', (type, amount, expected) => {
    expect(applyChipEvent(5, event(type, amount))).toBe(expected);
  });

  it('ne descend jamais sous zéro', () => {
    expect(applyChipEvent(4, event('bet', 50))).toBe(0);
  });

  it.each([0, -5, Number.NaN, Number.POSITIVE_INFINITY])('ignore un montant invalide (%s)', (amount) => {
    expect(applyChipEvent(7, event('earn', amount))).toBe(7);
  });

  it('tronque les décimales et plafonne un événement', () => {
    expect(applyChipEvent(0, event('earn', 2.9))).toBe(2);
    expect(applyChipEvent(0, event('earn', 10_000))).toBe(CHIP_LIMITS.maxEventAmount);
  });

  it('plafonne le solde et répare un solde invalide', () => {
    expect(applyChipEvent(CHIP_LIMITS.maxBalance, event('earn', 50))).toBe(CHIP_LIMITS.maxBalance);
    expect(applyChipEvent(-20, event('earn', 5))).toBe(5);
    expect(applyChipEvent(Number.NaN, event('earn', 5))).toBe(5);
  });

  it('ne connaît aucun événement d’achat : les jetons ne s’achètent pas', () => {
    const purchase = { type: 'purchase', amount: 50, reason: 'carte bancaire', at: NOON } as unknown as ChipEvent;
    expect(applyChipEvent(10, purchase)).toBeLessThanOrEqual(10);
  });
});

describe('registre', () => {
  it('démarre avec le solde offert', () => {
    expect(createLedger().balance).toBe(CHIP_LIMITS.startingBalance);
  });

  it('borne l’historique', () => {
    let ledger = createLedger();
    for (let i = 0; i < CHIP_LIMITS.historySize + 5; i += 1) {
      ledger = recordChipEvent(ledger, event('earn', 1));
    }
    expect(ledger.events).toHaveLength(CHIP_LIMITS.historySize);
  });
});

describe('claimLearningReward', () => {
  const read = { kind: 'exhibit-read', targetId: 'crispr' } as const;

  it('récompense une lecture une seule fois', () => {
    const first = claimLearningReward(createLedger(), read, NOON);
    expect(first.granted).toBe(LEARNING_REWARDS['exhibit-read']);
    expect(first.ledger.balance).toBe(CHIP_LIMITS.startingBalance + first.granted);
    const second = claimLearningReward(first.ledger, read, NOON);
    expect(second).toMatchObject({ granted: 0, refusal: 'already-claimed' });
    expect(second.ledger).toBe(first.ledger);
  });

  function exhausted(): ChipLedger {
    return { ...createLedger(), day: '2026-12-03', earnedToday: CHIP_LIMITS.dailyEarnCap - 1 };
  }

  it('respecte le plafond quotidien, puis le remet à zéro le lendemain', () => {
    const partial = claimLearningReward(exhausted(), { kind: 'tour-completed', targetId: 'v1' }, NOON);
    expect(partial.granted).toBe(1);
    const refused = claimLearningReward(partial.ledger, { kind: 'quiz-passed', targetId: 'q1' }, NOON);
    expect(refused).toMatchObject({ granted: 0, refusal: 'daily-cap' });
    const tomorrow = claimLearningReward(partial.ledger, { kind: 'quiz-passed', targetId: 'q1' }, NEXT_DAY);
    expect(tomorrow.granted).toBe(LEARNING_REWARDS['quiz-passed']);
    expect(tomorrow.ledger).toMatchObject({ day: '2026-12-04', earnedToday: LEARNING_REWARDS['quiz-passed'] });
  });
});

describe('restoreLedger', () => {
  it.each([null, 'texte', 42, undefined])('repart de zéro sur une donnée illisible (%s)', (raw) => {
    expect(restoreLedger(raw)).toEqual(createLedger());
  });

  it('garde les champs valides et écarte le reste', () => {
    const restored = restoreLedger({
      balance: 1e9,
      events: [event('earn', 3), { type: 'purchase', amount: 1, reason: 'x', at: 0 }, null, 'x'],
      claimed: ['exhibit-read:a', 12],
      day: '2026-12-03',
      earnedToday: 7,
    });
    expect(restored).toEqual({
      balance: CHIP_LIMITS.maxBalance,
      events: [event('earn', 3)],
      claimed: ['exhibit-read:a'],
      day: '2026-12-03',
      earnedToday: 7,
    });
  });

  it('remplace les champs de mauvais type par leurs valeurs par défaut', () => {
    const restored = restoreLedger({ balance: 'beaucoup', events: {}, claimed: 'x', day: 3, earnedToday: '9' });
    expect(restored).toEqual(createLedger());
  });
});
