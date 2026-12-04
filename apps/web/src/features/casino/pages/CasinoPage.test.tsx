import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { axe } from 'vitest-axe';
import { LEARNING_REWARDS } from '@mnemosyne/core/casino';
import { STARTING_BALANCE, useCasinoStore } from '../store';
import CasinoPage, { keyedEvents } from './CasinoPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <CasinoPage />
    </MemoryRouter>,
  );
}

describe('CasinoPage', () => {
  beforeEach(() => {
    useCasinoStore.getState().reset();
  });

  it('présente le solde, les jeux, le barème public et les réglages', () => {
    renderPage();
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Les jeux',
      'Gagner des jetons',
      'Derniers mouvements',
      'Réglages du casino',
    ]);
    expect(screen.getByText(`${STARTING_BALANCE} jetons`)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Roue du Destin' })).toHaveAttribute('href', '/casino/roue');
    expect(screen.getByRole('link', { name: 'Vrai ou Bluff avec Fortuna' })).toHaveAttribute('href', '/casino/vrai-ou-bluff');
    expect(screen.getAllByRole('row')).toHaveLength(Object.keys(LEARNING_REWARDS).length + 1);
    expect(screen.getByText(/Aucun mouvement/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sons du casino' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('group', { name: 'Votre avatar de joueur' })).toBeInTheDocument();
  });

  it('montre le statut VIP et les derniers mouvements', () => {
    const { grantVip, bet, learn } = useCasinoStore.getState();
    grantVip();
    bet(3, 'roue');
    learn({ kind: 'exhibit-read', targetId: 'a' });
    renderPage();
    expect(screen.getByText(/Statut VIP accordé par Argus/)).toBeInTheDocument();
    const items = screen.getAllByRole('listitem').map((li) => li.textContent);
    expect(items).toEqual(expect.arrayContaining(['Gain : +2', 'Mise perdue : −3', 'Bonus : +25']));
  });

  it('invite à passer devant Argus tant que le statut VIP n’est pas accordé', () => {
    renderPage();
    expect(screen.getByRole('link', { name: 'Passer devant le physionomiste (facultatif)' })).toHaveAttribute(
      'href',
      '/argus',
    );
  });

  it('donne des clés uniques à des mouvements identiques', () => {
    const event = { type: 'earn' as const, amount: 2, reason: 'x', at: 1 };
    expect(keyedEvents([event, event]).map((e) => e.key)).toEqual(['1-earn-x-2-1', '1-earn-x-2-2']);
  });

  it('n’a aucune violation d’accessibilité détectable', async () => {
    const { container } = renderPage();
    expect(await axe(container)).toHaveNoViolations();
  });
});
