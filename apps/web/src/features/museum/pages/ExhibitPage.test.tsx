import { exhibits } from '@mnemosyne/content';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { expectNoAxeViolations } from '../../../lib/axe';
import ExhibitPage from './ExhibitPage';

function renderAt(path: string) {
  const router = createMemoryRouter([{ path: '/oeuvres/:exhibitId', element: <ExhibitPage /> }], {
    initialEntries: [path],
  });
  return render(<RouterProvider router={router} />);
}

describe('ExhibitPage', () => {
  it('affiche le cartel en titre de page avec un fil d’Ariane', async () => {
    const [exhibit] = exhibits;
    expect(exhibit).toBeDefined();
    if (exhibit === undefined) {
      return;
    }
    const { container } = renderAt(`/oeuvres/${exhibit.id}`);
    expect(screen.getByRole('heading', { level: 1, name: exhibit.title })).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Fil d’Ariane' })).toBeTruthy();
    expect(document.title).toContain(exhibit.title);
    await expectNoAxeViolations(container);
  });

  it('propose des pistes quand l’œuvre n’existe pas', () => {
    renderAt('/oeuvres/inconnue');
    expect(screen.getByRole('heading', { level: 1, name: 'Œuvre introuvable' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Rechercher une œuvre' }).getAttribute('href')).toBe(
      '/recherche',
    );
  });
});
