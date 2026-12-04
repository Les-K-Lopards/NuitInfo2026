import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { axe } from 'vitest-axe';
import { routes } from './routes';
import { useCasinoStore } from './store';

function renderAt(path: string) {
  return render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />);
}

describe('routes du casino', () => {
  beforeEach(() => {
    useCasinoStore.getState().reset();
  });

  it.each([
    ['/casino', 'Casino du Temps'],
    ['/casino/roue', 'Roue du Destin'],
    ['/casino/vrai-ou-bluff', 'Vrai ou Bluff avec Fortuna'],
    ['/casino/cartes', 'Cartes Chrono'],
    ['/salle-inconnue', 'Rien ne va plus : 404'],
  ])('%s affiche la page « %s » sans violation axe', async (path, title) => {
    const { container } = renderAt(path);
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it.each(['/casino/roue', '/casino/vrai-ou-bluff', '/casino/cartes'])(
    '%s propose un retour au Casino du Temps',
    async (path) => {
      renderAt(path);
      const back = await screen.findByRole('link', { name: 'Retour au Casino du Temps' });
      expect(back).toHaveAttribute('href', '/casino');
    },
  );
});
