import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { expectNoAxeViolations } from '../../../lib/axe';
import { JURY_CHALLENGES } from '../challenges';
import JuryPage from './JuryPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <JuryPage />
    </MemoryRouter>,
  );
}

describe('JuryPage', () => {
  it('présente le sujet national et chaque défi avec son lien, sans violation d’accessibilité', async () => {
    const { container } = renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'Guide du jury' })).toBeTruthy();
    expect(JURY_CHALLENGES.map(({ id }) => id)).toEqual([
      'musee',
      'casino',
      'argus',
      'litha',
      'mcp',
      'tps',
    ]);
    for (const challenge of JURY_CHALLENGES) {
      expect(screen.getByRole('heading', { level: 2, name: challenge.title })).toBeTruthy();
      const where = screen.getAllByRole('link', {
        name: (name) => name.startsWith(challenge.where),
      })[0];
      expect(where?.getAttribute('href')).toBe(challenge.path);
    }
    await expectNoAxeViolations(container);
  });

  it.each(JURY_CHALLENGES.map((challenge) => [challenge.id, challenge.dossier] as const))(
    'le défi %s renvoie vers son dossier dans le dépôt public',
    (_id, dossier) => {
      renderPage();
      const link = screen
        .getAllByRole('link')
        .find((anchor) => anchor.getAttribute('href') === dossier.href);
      expect(link?.textContent).toContain(dossier.label);
      expect(
        dossier.href.startsWith('https://github.com/Les-K-Lopards/NuitInfo2026/blob/main/'),
      ).toBe(true);
      expect(link?.getAttribute('rel')).toBe('noopener noreferrer');
    },
  );

  it('montre Toyota TPS dans le dépôt public, ouvert dans un nouvel onglet', () => {
    renderPage();
    const runs = screen.getByRole('link', { name: /runs « TPS Challenge »/ });
    expect(runs.getAttribute('href')).toBe(
      'https://github.com/Les-K-Lopards/NuitInfo2026/actions/workflows/appeler-tps-challenge.yml',
    );
    expect(runs.getAttribute('target')).toBe('_blank');
  });

  it('affiche l’adresse MCP absolue du site courant', () => {
    renderPage();
    expect(screen.getByText(`${globalThis.location.origin}/mcp`).tagName).toBe('CODE');
  });

  it('renvoie vers les réglages d’accessibilité et le dépôt', () => {
    renderPage();
    expect(
      screen.getAllByRole('link', { name: 'Accessibilité et réglages' })[0]?.getAttribute('href'),
    ).toBe('/accessibilite');
    expect(screen.getByRole('link', { name: /dépôt du projet/ })).toBeTruthy();
  });
});
