import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { expectNoAxeViolations } from '../../lib/axe';
import { MAIN_NAV } from './navigation';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';

vi.mock('../../features/casino/store', () => ({
  useCasinoStore: <T,>(selector: (state: { balance: number }) => T) => selector({ balance: 1234 }),
}));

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
  const router = createMemoryRouter(
    MAIN_NAV.map((item) => ({ path: item.to, element })),
    { initialEntries: [path] },
  );
  return render(<RouterProvider router={router} />);
}

describe('SiteHeader et SiteFooter', () => {
  it('affichent repères, navigation et solde sans violation axe', async () => {
    const { container } = renderShell('/frise');
    expect(screen.getByRole('banner')).toBeTruthy();
    expect(screen.getByRole('contentinfo')).toBeTruthy();
    const nav = screen.getByRole('navigation', { name: 'Navigation principale' });
    expect(within(nav).getAllByRole('link')).toHaveLength(MAIN_NAV.length);
    expect(within(nav).getByRole('link', { name: /Frise/ }).getAttribute('aria-current')).toBe(
      'page',
    );
    expect(
      screen.getByRole('link', { name: /1\s234 jetons de mémoire/ }).getAttribute('href'),
    ).toBe('/casino');
    expect(screen.getByRole('link', { name: /Code source/ }).getAttribute('rel')).toBe(
      'noopener noreferrer',
    );
    await expectNoAxeViolations(container);
  });

  it('ouvre le menu puis le referme après une navigation', async () => {
    renderShell('/');
    const toggle = screen.getByRole('button', { name: /Menu/ });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    await userEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    await userEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');

    await userEvent.click(toggle);
    await userEvent.click(screen.getByRole('link', { name: /Salles/ }));
    expect(screen.getByRole('button', { name: /Menu/ }).getAttribute('aria-expanded')).toBe(
      'false',
    );
  });
});
