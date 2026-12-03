import { act, fireEvent, render as renderDom, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import CafePage from './CafePage';

/** PageHeading lit la route courante : la page est rendue dans un routeur mémoire. */
function render(ui: ReactElement) {
  return renderDom(<MemoryRouter>{ui}</MemoryRouter>);
}

function modal(): HTMLDialogElement | null | undefined {
  const hosts = document.body.querySelectorAll(':scope > [data-litha-coffee-loader]');
  return hosts[0]?.shadowRoot?.querySelector('dialog');
}

function configSnippet(): string {
  return screen.getByText('Votre configuration (JavaScript)').parentElement?.querySelector('code')?.textContent ?? '';
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('CafePage', () => {
  it('présente le loader, ses liens et un aperçu en direct', () => {
    render(<CafePage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Café Litha' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Le paquet sur npm' })).toHaveAttribute(
      'href',
      'https://www.npmjs.com/package/@k-lopards/litha-coffee-loader',
    );
    const preview = document.querySelector('[aria-hidden="true"] [data-litha-coffee-loader]');
    expect(preview?.shadowRoot?.querySelector('dialog')?.hasAttribute('data-inline')).toBe(true);
  });

  it('met à jour le code quand on change les réglages, puis réinitialise', () => {
    render(<CafePage />);
    fireEvent.click(screen.getByRole('radio', { name: 'Cappuccino' }));
    fireEvent.change(screen.getByRole('slider'), { target: { value: '25' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Titre de la modale' }), { target: { value: 'Ma pause' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Message personnalisé' }), { target: { value: 'Hop' } });
    fireEvent.change(screen.getByLabelText('Carrosserie'), { target: { value: '#123456' } });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Aperçu « mouvement réduit »' }));
    expect(configSnippet()).toContain("drink: 'cappuccino'");
    expect(configSnippet()).toContain('loader.setProgress(25);');
    expect(configSnippet()).toContain("messages: { title: 'Ma pause' }");
    expect(configSnippet()).toContain("theme: { primary: '#123456' }");
    fireEvent.click(screen.getByRole('checkbox', { name: 'Mode indéterminé (durée inconnue)' }));
    expect(screen.getByRole('slider')).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser' }));
    expect(configSnippet()).toContain('loader.setProgress(60);');
  });

  it.each([
    ['progression simulée', false],
    ['attente indéterminée', true],
  ])('lance la vraie modale (%s) puis la ferme', async (_label, indeterminate) => {
    vi.useFakeTimers();
    render(<CafePage />);
    if (indeterminate) {
      fireEvent.click(screen.getByRole('checkbox', { name: 'Mode indéterminé (durée inconnue)' }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Lancer la démo' }));
    expect(modal()?.hasAttribute('open')).toBe(true);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(4000);
    });
    expect(modal()?.dataset.state).toBe('done');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1200);
    });
    expect(modal()).toBeUndefined();
  });

  it.each([
    ['copied', () => Promise.resolve(), 'Code copié dans le presse-papiers.'],
    ['failed', () => Promise.reject(new Error('refus')), 'Copie impossible : sélectionnez le code à la main.'],
  ])('annonce le résultat de la copie (%s)', async (_label, writeText, message) => {
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    render(<CafePage />);
    await act(async () => {
      fireEvent.click(screen.getAllByRole('button', { name: 'Copier' })[0] as HTMLElement);
    });
    expect(screen.getByText(message)).toHaveAttribute('role', 'status');
  });

  it('signale l’absence de presse-papiers', () => {
    vi.stubGlobal('navigator', {});
    render(<CafePage />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Copier' })[1] as HTMLElement);
    expect(screen.getByText(/Copie impossible/)).toHaveAttribute('role', 'status');
  });

  it('n’a aucune violation axe', async () => {
    const { container } = render(<CafePage />);
    expect(await axe(container, { rules: { 'color-contrast': { enabled: false } } })).toHaveNoViolations();
  });
});
