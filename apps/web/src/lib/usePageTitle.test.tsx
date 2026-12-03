import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, Link, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { PageHeading } from '../design/PageHeading';
import { APP_NAME, formatDocumentTitle } from './usePageTitle';

describe('formatDocumentTitle', () => {
  it.each([
    ['Frise', `Frise · ${APP_NAME}`],
    ['  ', `${APP_NAME}, le Musée des souvenirs du futur`],
    [undefined, `${APP_NAME}, le Musée des souvenirs du futur`],
  ])('%s', (title, expected) => {
    expect(formatDocumentTitle(title)).toBe(expected);
  });
});

function Page({ title, to }: Readonly<{ title: string; to: string }>) {
  return (
    <>
      <PageHeading eyebrow="Mnémosyne">{title}</PageHeading>
      <Link to={to}>Suivant</Link>
    </>
  );
}

describe('PageHeading', () => {
  it('titre l’onglet et prend le focus après une navigation seulement', async () => {
    const router = createMemoryRouter([
      { path: '/', element: <Page title="Hall" to="/frise" /> },
      { path: '/frise', element: <Page title="Frise" to="/" /> },
    ]);
    render(<RouterProvider router={router} />);
    expect(document.title).toBe(`Hall · ${APP_NAME}`);
    expect(document.activeElement).toBe(document.body);

    await userEvent.click(screen.getByRole('link', { name: 'Suivant' }));
    const heading = await screen.findByRole('heading', { level: 1, name: 'Frise' });
    expect(document.activeElement).toBe(heading);
    expect(document.title).toBe(`Frise · ${APP_NAME}`);
  });

  it('ne vole pas le focus quand seuls les paramètres changent', async () => {
    const router = createMemoryRouter([
      { path: '/', element: <Page title="Recherche" to="/?q=robot" /> },
    ]);
    render(<RouterProvider router={router} />);
    const link = screen.getByRole('link', { name: 'Suivant' });
    await userEvent.click(link);
    expect(router.state.location.search).toBe('?q=robot');
    expect(document.activeElement).toBe(link);
  });

  it('accepte un titre d’onglet explicite pour un titre riche', () => {
    const router = createMemoryRouter([
      {
        path: '/',
        element: (
          <PageHeading documentTitle="Salle Espace" className="x">
            <span>Salle</span> Espace
          </PageHeading>
        ),
      },
    ]);
    render(<RouterProvider router={router} />);
    expect(document.title).toBe(`Salle Espace · ${APP_NAME}`);
  });
});
