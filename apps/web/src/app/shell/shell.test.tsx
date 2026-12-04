import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { expectNoAxeViolations } from '../../lib/axe';
import { isCurrentSection, MAIN_NAV } from './navigation';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';

function renderShell(path = '/') {
  const element = (
    <>
      <SiteHeader />
      <main>
        <h1>Page</h1>
      </main>
      <SiteFooter />
    </>
  );
  const router = createMemoryRouter([{ path: '*', element }], { initialEntries: [path] });
  return render(<RouterProvider router={router} />);
}

function mainNav() {
  return screen.getByRole('navigation', { name: 'Navigation principale' });
}

describe('SiteHeader et SiteFooter', () => {
  it('affichent repères, quatre rubriques et pied de page sans violation axe', async () => {
    const { container } = renderShell('/salles');
    expect(screen.getByRole('banner')).toBeTruthy();
    expect(screen.getByRole('contentinfo')).toBeTruthy();
    const links = within(mainNav()).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      'Le musée',
      'Visite 3D',
      'Activités',
      'Livre d’or',
    ]);
    expect(within(mainNav()).getByRole('link', { name: 'Le musée' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: /Mnémosyne/ })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Accessibilité' })).toHaveAttribute(
      'href',
      '/accessibilite',
    );
    expect(screen.getByRole('link', { name: /Code source/ })).toHaveAttribute(
      'rel',
      'noopener noreferrer',
    );
    expect(screen.getByText(/Visiter comporte des risques/)).toBeTruthy();
    await expectNoAxeViolations(container);
  });

  it.each([
    ['/salles/espace', 'Le musée'],
    ['/oeuvres/wikipedia', 'Le musée'],
    ['/casino/roue', 'Activités'],
    ['/argus', 'Activités'],
  ])('sur %s, la rubrique « %s » est signalée', (path, label) => {
    renderShell(path);
    expect(within(mainNav()).getByRole('link', { name: label })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  it('ouvre le menu puis le referme après une navigation', async () => {
    renderShell('/');
    const toggle = screen.getByRole('button', { name: 'Menu' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(toggle);
    await userEvent.click(within(mainNav()).getByRole('link', { name: 'Activités' }));
    expect(screen.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('isCurrentSection', () => {
  const museum = MAIN_NAV[0]!;
  it.each([
    ['/salles', true],
    ['/salles/espace', true],
    ['/visite', true],
    ['/visite-3d', false],
    ['/sallesx', false],
    ['/', false],
  ])('%s appartient au musée : %s', (path, expected) => {
    expect(isCurrentSection(path, museum)).toBe(expected);
  });
});
