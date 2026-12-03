import { beforeEach, describe, expect, it } from 'vitest';
import { STARTING_BALANCE, useCasinoStore } from './store';

const store = () => useCasinoStore.getState();

describe('useCasinoStore', () => {
  beforeEach(() => {
    useCasinoStore.setState({ balance: STARTING_BALANCE, events: [], vip: false, tourIds: [] });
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

  it('accorde le statut VIP et retient la visite', () => {
    store().grantVip();
    store().setTour(['a', 'b']);
    expect(store().vip).toBe(true);
    expect(store().tourIds).toEqual(['a', 'b']);
  });
});
