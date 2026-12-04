import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { axe } from 'vitest-axe';
import { exhibits, rooms } from '@mnemosyne/content';
import { boosterRates, buildDeck, CARDS, RARITIES, RARITY_LABELS } from '@mnemosyne/core/casino';
import { rngFromSource } from '@mnemosyne/core/shared';
import { STARTING_BALANCE, useCasinoStore } from '../store';
import { absentRaritiesNote, boosterMessage, ChronoCards } from './ChronoCards';

/** Une seule œuvre : chaque booster donne 1 nouveauté, 2 doublons et le jackpot de sa salle. */
const single = exhibits.slice(0, 1);
const roomOf = rooms.find((r) => r.id === single[0].roomId);

function renderCards(secrets?: Record<string, string>) {
  return render(
    <MemoryRouter>
      <ChronoCards rooms={rooms} exhibits={single} secrets={secrets} rng={rngFromSource(() => 0)} />
    </MemoryRouter>,
  );
}

describe('ChronoCards', () => {
  beforeEach(() => {
    useCasinoStore.getState().reset();
  });

  it('affiche les taux d’apparition exacts, et nomme sous le tableau les raretés absentes', () => {
    renderCards();
    const table = screen.getByRole('table', { name: /Taux d’apparition/ });
    const note = absentRaritiesNote(boosterRates(buildDeck(single)));
    const absent = RARITIES.filter((rarity) => note.includes(RARITY_LABELS[rarity]));
    expect(table.querySelectorAll('tbody tr')).toHaveLength(RARITIES.length - absent.length);
    expect(absent.length).toBeGreaterThan(0);
    expect(screen.getByText(note)).toBeInTheDocument();
    expect(screen.getByText(/^Carte à découvrir · /)).toBeInTheDocument();
  });

  it('ouvre un booster, annonce doublons et jackpot, puis dévoile l’œuvre secrète', async () => {
    renderCards({ [single[0].roomId]: 'Le secret de la salle.' });
    await userEvent.click(screen.getByRole('button', { name: /Ouvrir un booster/ }));
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('1 nouvelle(s) carte(s) sur 3');
    expect(status).toHaveTextContent('Doublons recyclés : +2 jeton(s)');
    expect(status).toHaveTextContent(`JACKPOT ! Salle « ${roomOf?.title} » complète`);
    expect(screen.getByText('Le secret de la salle.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: single[0].title })).toHaveAttribute('href', `/oeuvres/${single[0].id}`);
    const refund = 2 * CARDS.duplicateRefund;
    expect(useCasinoStore.getState().balance).toBe(STARTING_BALANCE - CARDS.boosterCost + refund + CARDS.jackpotBonus);
    await userEvent.click(screen.getByRole('button', { name: /Ouvrir un booster/ }));
    expect(screen.getByText(/×6/)).toBeInTheDocument();
  });

  it('montre un secret générique sans texte de contenu', async () => {
    renderCards();
    await userEvent.click(screen.getByRole('button', { name: /Ouvrir un booster/ }));
    expect(screen.getByText(/signée « vous »/)).toBeInTheDocument();
  });

  it('sans assez de jetons, le bouton reste focalisable et explique pourquoi', async () => {
    useCasinoStore.setState({ balance: CARDS.boosterCost - 1 });
    renderCards();
    const button = screen.getByRole('button', { name: /Ouvrir un booster/ });
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveAccessibleDescription(/Il faut 5 jetons/);
    await userEvent.click(button);
    expect(button).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent('Il faut 5 jetons');
    expect(useCasinoStore.getState().collection).toEqual({});
  });

  it.each([
    [{ commune: 0.6, rare: 0.25, epique: 0.12, legendaire: 0.03 }, ''],
    [{ commune: 0, rare: 0.6, epique: 0.3, legendaire: 0.1 }, 'Aucune carte Commune dans cette collection : leur taux est de 0 %.'],
    [{ commune: 0, rare: 1, epique: 0, legendaire: 0 }, 'Aucune carte Commune ni Épique ni Légendaire dans cette collection : leur taux est de 0 %.'],
  ])('absentRaritiesNote(%o) = « %s »', (rates, expected) => {
    expect(absentRaritiesNote(rates)).toBe(expected);
  });

  it('résume un booster sans doublon ni jackpot', () => {
    const message = boosterMessage({ collection: {}, newCards: [], duplicates: [], refund: 0, jackpots: [] }, (id) => id);
    expect(message).toBe('Booster ouvert : 0 nouvelle(s) carte(s) sur 3.');
  });

  it('n’a aucune violation d’accessibilité détectable', async () => {
    const { container } = renderCards();
    await userEvent.click(screen.getByRole('button', { name: /Ouvrir un booster/ }));
    expect(await axe(container)).toHaveNoViolations();
  });
});
