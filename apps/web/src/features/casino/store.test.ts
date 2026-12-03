import { beforeEach, describe, expect, it } from 'vitest';
import { buildDeck, CARDS, ELO, LEARNING_REWARDS } from '@mnemosyne/core/casino';
import { exhibits } from '@mnemosyne/content';
import { rngFromSource } from '@mnemosyne/core/shared';
import { SECRET_BONUS } from './easterEggs';
import { STARTING_BALANCE, useCasinoStore, VIP_BONUS } from './store';

const store = () => useCasinoStore.getState();

describe('useCasinoStore', () => {
  beforeEach(() => {
    store().reset();
  });

  it('gagne, mise et encaisse des jetons', () => {
    store().earn(10, 'œuvre lue');
    expect(store().bet(30, 'roue')).toBe(true);
    store().payout(60, 'gain');
    expect(store().balance).toBe(STARTING_BALANCE + 40);
    expect(store().events.map((event) => event.type)).toEqual(['earn', 'bet', 'payout']);
  });

  it.each([0, -5, 1.5, Number.NaN])('ignore un montant invalide (%s)', (amount) => {
    store().earn(amount, 'x');
    store().payout(amount, 'x');
    expect(store().bet(amount, 'x')).toBe(false);
    expect(store().balance).toBe(STARTING_BALANCE);
  });

  it('refuse une mise supérieure au solde', () => {
    expect(store().bet(STARTING_BALANCE + 1, 'trop')).toBe(false);
  });

  it('accorde le statut VIP une seule fois, avec son bonus, et retient la visite', () => {
    store().grantVip();
    store().grantVip();
    store().setTour(['a', 'b']);
    expect(store()).toMatchObject({ vip: true, tourIds: ['a', 'b'], balance: STARTING_BALANCE + VIP_BONUS });
  });

  it('récompense une lecture une seule fois et apprend les intérêts', () => {
    const action = { kind: 'exhibit-read', targetId: 'crispr' } as const;
    expect(store().learn(action, ['Génétique'])).toBe(LEARNING_REWARDS['exhibit-read']);
    expect(store().learn(action, ['Génétique'])).toBe(0);
    expect(store().visited).toEqual(['crispr']);
    expect(store().interests.génétique).toBeGreaterThan(0);
    expect(store().balance).toBe(STARTING_BALANCE + LEARNING_REWARDS['exhibit-read']);
  });

  it('une visite terminée rapporte sans marquer d’œuvre vue ni toucher aux intérêts', () => {
    store().learn({ kind: 'tour-completed', targetId: 'v1' });
    expect(store()).toMatchObject({ visited: [], interests: {} });
  });

  it('enregistre une manche de Vrai ou Bluff (Elo, historique, jetons)', () => {
    store().recordBluff({ cardId: 'b1', stake: 3, correct: true, chips: 4 });
    store().recordBluff({ cardId: 'b1', stake: 5, correct: false, chips: -17 });
    store().recordBluff({ cardId: 'b2', stake: 1, correct: true, chips: 0 });
    const { bluff, balance } = store();
    expect(balance).toBe(STARTING_BALANCE + 4 - 17);
    expect(bluff.seen).toEqual(['b1', 'b2']);
    expect(bluff.history).toHaveLength(3);
    expect(bluff.rating).not.toBe(ELO.initial);
  });

  it('ne retire jamais plus que le solde', () => {
    useCasinoStore.setState({ balance: 5 });
    store().recordBluff({ cardId: 'b1', stake: 5, correct: false, chips: -17 });
    expect(store().balance).toBe(0);
    expect(store().events.at(-1)).toMatchObject({ type: 'bet', amount: 5 });
  });

  it('récompense chaque code secret une seule fois', () => {
    expect(store().claimSecret('konami')).toBe(SECRET_BONUS.konami);
    expect(store().claimSecret('konami')).toBe(0);
    expect(store().claimSecret('triple-sept')).toBe(SECRET_BONUS['triple-sept']);
    expect(store().balance).toBe(STARTING_BALANCE + SECRET_BONUS.konami + SECRET_BONUS['triple-sept']);
  });

  it('ouvre un booster contre des jetons, rembourse les doublons et paie le jackpot', () => {
    const deck = buildDeck(exhibits.slice(0, 1));
    const result = store().openBooster(deck, rngFromSource(() => 0));
    expect(result?.newCards).toHaveLength(1);
    expect(result?.duplicates).toHaveLength(CARDS.boosterSize - 1);
    expect(store().jackpots).toEqual([deck[0].roomId]);
    const refund = (CARDS.boosterSize - 1) * CARDS.duplicateRefund;
    expect(store().balance).toBe(STARTING_BALANCE - CARDS.boosterCost + refund + CARDS.jackpotBonus);
  });

  it('refuse un booster sans jetons ou sans cartes', () => {
    expect(store().openBooster([])).toBeUndefined();
    useCasinoStore.setState({ balance: CARDS.boosterCost - 1 });
    expect(store().openBooster(buildDeck(exhibits))).toBeUndefined();
    expect(store().collection).toEqual({});
  });

  it('relit le localStorage sans lui faire confiance', async () => {
    localStorage.setItem(
      'mnemosyne-casino',
      JSON.stringify({ state: { balance: 1e9, vip: 'oui', tourIds: ['x', 3], bluff: { rating: 'max' } }, version: 1 }),
    );
    await useCasinoStore.persist.rehydrate();
    expect(store()).toMatchObject({ balance: 9_999, vip: false, tourIds: ['x'], bluff: { rating: ELO.initial } });
  });

  it('ne persiste que les données, jamais les actions', () => {
    store().earn(3, 'x');
    const saved = JSON.parse(localStorage.getItem('mnemosyne-casino') ?? '{}') as { state: Record<string, unknown> };
    expect(saved.state.balance).toBe(STARTING_BALANCE + 3);
    expect(saved.state).not.toHaveProperty('earn');
  });
});
