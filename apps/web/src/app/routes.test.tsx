import { getRoom } from '@mnemosyne/content';
import { render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { APP_NAME } from '../lib/usePageTitle';
import { routes } from './routes';

/** Pages chargées à la demande : sous charge (suite complète en parallèle), le premier import peut dépasser 1 s. */
const LAZY_PAGE = { timeout: 10_000 };

function renderAt(path: string) {
  return render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />);
}

const PAGES: ReadonlyArray<readonly [string, string]> = [
  ['/', 'Le musée des réussites de l’humanité, de 2006 à 2046'],
  ['/salles', 'Le musée'],
  ['/salles/espace', getRoom('espace')?.title ?? 'Espace'],
  ['/salles/inconnue', 'Salle introuvable'],
  ['/oeuvres/oeuvre-inconnue', 'Œuvre introuvable'],
  ['/frise', 'Frise chronologique'],
  ['/visites', 'Visites guidées'],
  ['/visite?ids=a,b', 'Ma visite'],
  ['/expositions/inconnue', 'Exposition introuvable'],
  ['/recherche', 'Rechercher une œuvre'],
  ['/credits', 'Crédits'],
  ['/accessibilite', 'Accessibilité et réglages'],
  ['/jury', 'Guide du jury'],
  ['/visite-3d', 'Visite en 3D'],
  ['/activites', 'Activités'],
  ['/casino', 'Casino du Temps'],
  ['/casino/roue', 'Roue du Destin'],
  ['/casino/vrai-ou-bluff', 'Vrai ou Bluff avec Fortuna'],
  ['/casino/cartes', 'Cartes Chrono'],
  ['/argus', 'Argus, le détective'],
  ['/cafe-litha', 'Café Litha'],
  ['/livre-dor', 'Livre d’or'],
  ['/profil', 'Mon profil de visiteur'],
  ['/nulle-part', 'Rien ne va plus : 404'],
];

describe('registre des routes', () => {
  beforeEach(() => {
    document.title = '';
  });

  it.each(PAGES)('%s affiche « %s »', { timeout: 15_000 }, async (path, title) => {
    renderAt(path);
    expect(
      await screen.findByRole('heading', { level: 1, name: title }, LAZY_PAGE),
    ).toBeInTheDocument();
  });

  it.each(PAGES.filter(([path]) => path !== '/'))(
    '%s donne un titre d’onglet propre à la page (WCAG 2.4.2)',
    { timeout: 15_000 },
    async (path) => {
      renderAt(path);
      await screen.findByRole('heading', { level: 1 }, LAZY_PAGE);
      await waitFor(() => expect(document.title.endsWith(` · ${APP_NAME}`)).toBe(true));
    },
  );

  it.each(PAGES.map(([path]) => path))(
    '%s : aucune violation axe, page entière',
    { timeout: 30_000 },
    async (path) => {
      const { container } = renderAt(path);
      await screen.findByRole('heading', { level: 1 }, LAZY_PAGE);
      expect(await axe(container)).toHaveNoViolations();
    },
  );

  it('a une mise en page accessible', async () => {
    const { container } = renderAt('/');
    await screen.findByRole('heading', { level: 1 }, LAZY_PAGE);
    expect(screen.getByRole('link', { name: 'Aller au contenu' })).toHaveAttribute(
      'href',
      '#contenu',
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
