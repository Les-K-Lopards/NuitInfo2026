import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { axe } from 'vitest-axe';
import { bluffs, exhibits } from '@mnemosyne/content';
import { LEARNING_REWARDS } from '@mnemosyne/core/casino';
import { rngFromSource } from '@mnemosyne/core/shared';
import { STARTING_BALANCE, useCasinoStore } from '../store';
import { BluffGame } from './BluffGame';

/**
 * Source constante : 0,1 tire une archive réelle et, pour la carte surprise, interroge l'IA ;
 * 0,9 tire un bluff et, pour la carte surprise, sert une archive.
 */
const REAL = 0.1;
const FAKE = 0.9;

const liveCard = { id: 'x', title: 'Le grille-pain quantique', year: 2012, claim: 'Il grillait le pain.', debunk: 'Inventé.' };
const answering = (body: unknown) => vi.fn(async () => ({ ok: true, json: async () => body }) as Response);
const offline = () => vi.fn(async () => Promise.reject(new Error('hors ligne')));
const allIds = [...exhibits.map((e) => e.id), ...bluffs.map((b) => b.id)];

function renderGame(source: number, fetchImpl: typeof fetch = offline(), deck = { exhibits, bluffs }) {
  return render(
    <MemoryRouter>
      <BluffGame exhibits={deck.exhibits} bluffs={deck.bluffs} fetchImpl={fetchImpl} rng={rngFromSource(() => source)} />
    </MemoryRouter>,
  );
}

async function play(verdict: RegExp, stake: number) {
  await userEvent.click(screen.getByRole('radio', { name: verdict }));
  await userEvent.click(screen.getByRole('radio', { name: new RegExp(`^Mise ${stake},`) }));
  await userEvent.click(screen.getByRole('button', { name: 'Les jeux sont faits' }));
}

describe('BluffGame', () => {
  beforeEach(() => {
    useCasinoStore.getState().reset();
  });

  it('récompense un bon verdict sur une vraie archive, montre ses sources et y place le focus', async () => {
    renderGame(REAL);
    expect(screen.getByText('Choisissez d’abord « Vrai » ou « Bluff ».')).toBeInTheDocument();
    await play(/^Vrai/, 3);
    const heading = screen.getByRole('heading', { name: 'Bien vu !' });
    expect(heading).toHaveFocus();
    expect(screen.getByText(/\+4 jetons\./)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Bien vu : c’était vrai.');
    expect(useCasinoStore.getState().balance).toBe(STARTING_BALANCE + 4);
    expect(screen.getByRole('list', { name: 'Sources' }).querySelector('a')).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByText(/Brier moyen/)).toBeInTheDocument();
  });

  it('fait payer la surconfiance, puis donne le focus à la carte suivante et l’annonce', async () => {
    renderGame(FAKE);
    await play(/^Vrai/, 1);
    expect(screen.getByRole('heading', { name: 'Fortuna vous a eu !' })).toBeInTheDocument();
    expect(useCasinoStore.getState().balance).toBe(STARTING_BALANCE - 1);
    await userEvent.click(screen.getByRole('button', { name: 'Carte suivante' }));
    const card = within(screen.getByRole('article')).getByRole('heading');
    expect(card).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent(/^Nouvelle carte : \d{4}, « .+ »\.$/);
  });

  it('démasquer un bluff rapporte la récompense d’apprentissage, une fois', async () => {
    renderGame(FAKE);
    await play(/^Bluff/, 2);
    expect(screen.getByText(/pour avoir démasqué un bluff/)).toBeInTheDocument();
    expect(useCasinoStore.getState().balance).toBe(STARTING_BALANCE + 3 + LEARNING_REWARDS['bluff-spotted']);
  });

  it('une carte déjà jouée se rejoue en entraînement, sans jetons en jeu', async () => {
    useCasinoStore.setState((s) => ({ bluff: { ...s.bluff, seen: allIds } }));
    renderGame(REAL);
    expect(screen.getByText(/Manche d’entraînement : aucun jeton en jeu \(carte déjà jouée\)/)).toBeInTheDocument();
    await play(/^Vrai/, 5);
    expect(screen.getByText('Manche d’entraînement : aucun jeton en jeu.')).toBeInTheDocument();
    expect(useCasinoStore.getState().balance).toBe(STARTING_BALANCE);
  });

  it('sans jetons, on joue quand même (entraînement) et un bluff démasqué en redonne', async () => {
    useCasinoStore.setState({ balance: 0 });
    renderGame(FAKE);
    expect(screen.getByText(/\(solde vide\)/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'lisez une œuvre du musée' })).toHaveAttribute('href', '/salles');
    await play(/^Bluff/, 5);
    expect(useCasinoStore.getState().balance).toBe(LEARNING_REWARDS['bluff-spotted']);
  });

  it('carte surprise : un bluff inventé en direct par l’IA, boutons bloqués pendant l’attente', async () => {
    let release: ((response: Response) => void) | undefined;
    const fetchImpl = vi.fn(() => new Promise<Response>((resolve) => (release = resolve)));
    renderGame(REAL, fetchImpl);
    await play(/^Vrai/, 1);
    await userEvent.click(screen.getByRole('button', { name: 'Carte surprise de Fortuna' }));
    expect(screen.getByRole('button', { name: 'Carte suivante' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Fortuna réfléchit…' })).toBeDisabled();
    release?.({ ok: true, json: async () => ({ card: liveCard }) } as Response);
    expect(await screen.findByRole('heading', { name: liveCard.title })).toBeInTheDocument();
    expect(screen.getByText(/^Carte surprise de Fortuna : vraie archive/)).toBeInTheDocument();
  });

  it('carte surprise : parfois une vraie archive, sans appel réseau', async () => {
    const fetchImpl = answering({ card: liveCard });
    renderGame(FAKE, fetchImpl);
    await play(/^Bluff/, 1);
    await userEvent.click(screen.getByRole('button', { name: 'Carte surprise de Fortuna' }));
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent('Nouvelle carte');
    expect(screen.getByText(/^Carte surprise de Fortuna : vraie archive/)).toBeInTheDocument();
  });

  it('carte surprise : repli sur le sabot si l’IA ne répond pas', async () => {
    renderGame(REAL);
    await play(/^Vrai/, 1);
    await userEvent.click(screen.getByRole('button', { name: 'Carte surprise de Fortuna' }));
    expect(await screen.findByText(/Fortuna est à court d’idées/)).toBeInTheDocument();
    expect(screen.getByText('Carte tirée du sabot de Fortuna')).toBeInTheDocument();
  });

  it('annonce un sabot vide', () => {
    renderGame(REAL, offline(), { exhibits: [], bluffs: [] });
    expect(screen.getByText(/Le sabot est vide/)).toBeInTheDocument();
  });

  it('n’a aucune violation d’accessibilité détectable, avant et après la révélation', async () => {
    const { container } = renderGame(REAL);
    expect(await axe(container)).toHaveNoViolations();
    await play(/^Vrai/, 2);
    expect(await axe(container)).toHaveNoViolations();
  });
});
