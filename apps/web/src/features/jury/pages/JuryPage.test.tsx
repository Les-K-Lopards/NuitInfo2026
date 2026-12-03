import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { expectNoAxeViolations } from '../../../lib/axe';
import { JURY_CHALLENGES } from '../challenges';
import JuryPage from './JuryPage';

describe('JuryPage', () => {
  it('présente chaque défi avec son lien, sans violation d’accessibilité', async () => {
    const { container } = render(
      <MemoryRouter>
        <JuryPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Guide du jury' })).toBeTruthy();
    for (const challenge of JURY_CHALLENGES) {
      expect(screen.getByRole('heading', { level: 2, name: challenge.title })).toBeTruthy();
      expect(
        screen.getAllByRole('link', { name: challenge.where })[0]?.getAttribute('href'),
      ).toBe(challenge.path);
    }
    await expectNoAxeViolations(container);
  });

  it('renvoie vers les réglages d’accessibilité et le dépôt', () => {
    render(
      <MemoryRouter>
        <JuryPage />
      </MemoryRouter>,
    );
    expect(
      screen.getAllByRole('link', { name: 'Accessibilité et réglages' })[0]?.getAttribute('href'),
    ).toBe('/accessibilite');
    expect(screen.getByRole('link', { name: /dépôt du projet/ })).toBeTruthy();
  });
});
