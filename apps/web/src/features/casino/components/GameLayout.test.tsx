import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { axe } from 'vitest-axe';
import { useCasinoStore } from '../store';
import { GameLayout } from './GameLayout';

function renderLayout() {
  return render(
    <MemoryRouter>
      <GameLayout title="Jeu d’essai" intro="La règle du jeu, en clair.">
        <p>Plateau du jeu</p>
      </GameLayout>
    </MemoryRouter>,
  );
}

describe('GameLayout', () => {
  beforeEach(() => {
    useCasinoStore.getState().reset();
  });

  it('pose le titre, la règle, les sons coupés, le jeu et le chemin du retour', async () => {
    const { container } = renderLayout();
    expect(screen.getByRole('heading', { level: 1, name: 'Jeu d’essai' })).toBeInTheDocument();
    expect(screen.getByText('La règle du jeu, en clair.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sons du casino' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('Plateau du jeu')).toBeInTheDocument();
    const back = screen.getByRole('navigation', { name: 'Autres jeux' });
    expect(back.querySelectorAll('a')).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Retour au Casino du Temps' })).toHaveAttribute('href', '/casino');
    expect(screen.getByRole('link', { name: 'Toutes les activités' })).toHaveAttribute('href', '/activites');
    expect(await axe(container)).toHaveNoViolations();
  });
});
