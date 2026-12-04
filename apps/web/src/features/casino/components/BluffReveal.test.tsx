import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { axe } from 'vitest-axe';
import type { BetOutcome, BluffRoundCard } from '@mnemosyne/core/casino';
import { BluffReveal, chipsLabel, type RoundResult } from './BluffReveal';

const outcome = (chips: number, correct = chips >= 0): BetOutcome => ({ correct, confidence: 0.55, brier: 0.2, chips });
const result = (chips: number, practice = false, bonus = 0): RoundResult => ({ outcome: outcome(chips), practice, bonus });

const bluffCard: BluffRoundCard = {
  id: 'bluff-test',
  truth: 'bluff',
  title: 'Une carte inventée',
  year: 2018,
  claim: 'Un fait qui n’a jamais eu lieu.',
  explanation: 'Fortuna a tout inventé.',
  sources: [],
};

const realCard: BluffRoundCard = {
  ...bluffCard,
  id: 'vrai-test',
  truth: 'vrai',
  explanation: 'C’est documenté.',
  exhibitId: 'oeuvre-test',
  sources: [{ label: 'Source de test', url: 'https://example.org/source' }],
};

function renderReveal(card: BluffRoundCard, round: RoundResult) {
  return render(
    <MemoryRouter>
      <BluffReveal card={card} result={round} />
    </MemoryRouter>,
  );
}

describe('BluffReveal', () => {
  it.each([
    [result(1), '+1 jeton.'],
    [result(3), '+3 jetons.'],
    [result(-1), '-1 jeton.'],
    [result(-17), '-17 jetons.'],
    [result(0), 'Aucun jeton gagné ni perdu.'],
    [result(4, true), 'Manche d’entraînement : aucun jeton en jeu.'],
    [result(1, false, 2), '+1 jeton. +2 jetons pour avoir démasqué un bluff.'],
    [result(0, true, 1), 'Manche d’entraînement : aucun jeton en jeu. +1 jeton pour avoir démasqué un bluff.'],
  ])('chipsLabel(%o) = « %s »', (round, expected) => {
    expect(chipsLabel(round)).toBe(expected);
  });

  it('un bluff démasqué : verdict au focus, explication, ni lien ni sources', () => {
    renderReveal(bluffCard, result(1, false, 2));
    const heading = screen.getByRole('heading', { level: 2, name: 'Bien vu !' });
    expect(heading).toHaveFocus();
    expect(screen.getByText('C’était un bluff de Fortuna.')).toBeInTheDocument();
    expect(screen.getByText('Fortuna a tout inventé.')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Sources' })).not.toBeInTheDocument();
  });

  it('une vraie archive ratée : lien vers l’œuvre et sources ouvertes dans un nouvel onglet sûr', async () => {
    const { container } = renderReveal(realCard, { outcome: outcome(-4, false), practice: false, bonus: 0 });
    expect(screen.getByRole('heading', { level: 2, name: 'Fortuna vous a eu !' })).toHaveFocus();
    expect(screen.getByText('C’était vrai, et sourcé.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voir la vraie histoire au musée' })).toHaveAttribute(
      'href',
      '/oeuvres/oeuvre-test',
    );
    const source = screen.getByRole('link', { name: 'Source de test (nouvel onglet)' });
    expect(source).toHaveAttribute('target', '_blank');
    expect(source).toHaveAttribute('rel', 'noopener noreferrer');
    expect(await axe(container)).toHaveNoViolations();
  });
});
