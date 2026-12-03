import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { routes } from './routes';

/** Pages chargées à la demande : sous charge (suite complète en parallèle), le premier import peut dépasser 1 s. */
const LAZY_PAGE = { timeout: 10_000 };

function renderAt(path: string) {
  return render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />);
}

describe('registre des routes', () => {
  it.each([
    ['/', 'Bienvenue au musée Mnémosyne'],
    ['/salles', 'Les salles'],
    ['/salles/espace', 'Salle du musée'],
    ['/oeuvres/oeuvre-inconnue', 'Œuvre introuvable'],
    ['/frise', 'Frise chronologique'],
    ['/visites', 'Visites guidées'],
    ['/visite?ids=a,b', 'Ma visite'],
    ['/expositions/permanente', 'Exposition'],
    ['/recherche', 'Rechercher une œuvre'],
    ['/credits', 'Crédits'],
    ['/accessibilite', 'Accessibilité et réglages'],
    ['/jury', 'Espace jury'],
    ['/visite-3d', 'Visite en 3D'],
    ['/casino', 'Casino du Temps'],
    ['/casino/roue', 'Roue du Destin'],
    ['/casino/vrai-ou-bluff', 'Vrai ou bluff'],
    ['/casino/cartes', 'Cartes du temps'],
    ['/argus', 'Argus, le détective'],
    ['/cafe-litha', 'Café Litha'],
    ['/livre-dor', 'Livre d’or'],
    ['/nulle-part', 'Page introuvable'],
  ])('%s affiche « %s »', { timeout: 15_000 }, async (path, title) => {
    renderAt(path);
    expect(await screen.findByRole('heading', { level: 1, name: title }, LAZY_PAGE)).toBeInTheDocument();
  });

  it('a une mise en page accessible', async () => {
    const { container } = renderAt('/');
    await screen.findByRole('heading', { level: 1 }, LAZY_PAGE);
    expect(screen.getByRole('link', { name: 'Aller au contenu' })).toHaveAttribute('href', '#contenu');
    expect(await axe(container)).toHaveNoViolations();
  });
});
