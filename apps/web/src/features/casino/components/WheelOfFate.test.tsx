import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { axe } from 'vitest-axe';
import { exhibits, rooms } from '@mnemosyne/content';
import { useCasinoStore } from '../store';
import { slicePath } from './RouletteWheel';
import { NARRATION_LOADER_DELAY_MS, nextRotation, SPIN_SAFETY_MS, WheelOfFate } from './WheelOfFate';

const lithaDialog = () =>
  document.querySelector('[data-litha-coffee-loader]')?.shadowRoot?.querySelector('dialog');

function renderWheel(fetchImpl: typeof fetch) {
  return render(
    <MemoryRouter>
      <WheelOfFate rooms={rooms} exhibits={exhibits} fetchImpl={fetchImpl} />
    </MemoryRouter>,
  );
}

const narrated = () => vi.fn(async () => ({ ok: true, json: async () => ({ text: 'Récit de Fortuna.' }) }) as Response);
const offline = () => vi.fn(async () => Promise.reject(new Error('hors ligne')));
const spinButton = () => screen.getByRole('button', { name: /lancer la roue/i });

describe('WheelOfFate', () => {
  beforeEach(() => {
    useCasinoStore.getState().reset();
  });

  afterEach(() => {
    delete document.documentElement.dataset.motion;
  });

  it('sous mouvement réduit, annonce le résultat tout de suite et compose une visite narrée', async () => {
    document.documentElement.dataset.motion = 'reduce';
    const fetchImpl = narrated();
    renderWheel(fetchImpl);
    await userEvent.click(spinButton());
    expect(screen.getByRole('status')).toHaveTextContent(/La roue s’arrête sur .+ de chances/);
    expect(await screen.findByText('Récit de Fortuna.')).toBeInTheDocument();
    const room = /s’arrête sur (.+) \(/.exec(screen.getByRole('status').textContent ?? '')?.[1];
    expect(screen.getByText(`Visite sur mesure : ${room}`)).toBeInTheDocument();
    expect(screen.getByText(/composé par l’IA/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Commencer la visite' })).toHaveAttribute('href', expect.stringMatching(/^\/visite\?ids=/));
    expect(useCasinoStore.getState().tourIds.length).toBeGreaterThan(0);
    expect(screen.getByText(/\(tirée\)/)).toBeInTheDocument();
  });

  it('avec animation, tourne puis s’arrête à la fin de la transition (repli sans IA)', async () => {
    document.documentElement.dataset.motion = 'full';
    renderWheel(offline());
    await userEvent.click(spinButton());
    expect(screen.getByRole('button', { name: 'Rien ne va plus…' })).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent(/rien ne va plus/i);
    fireEvent.transitionEnd(screen.getByTestId('wheel-rotor'));
    expect(screen.getByRole('status')).toHaveTextContent('La roue s’arrête sur');
    expect(await screen.findByText(/Récit du croupier/)).toBeInTheDocument();
    expect(spinButton()).toBeEnabled();
  });

  it('s’arrête d’office si la transition ne se termine jamais (onglet masqué, interruption)', () => {
    vi.useFakeTimers();
    try {
      document.documentElement.dataset.motion = 'full';
      renderWheel(offline());
      fireEvent.click(spinButton());
      expect(screen.getByRole('status')).toHaveTextContent('Lancer n° 1 : rien ne va plus');
      act(() => {
        vi.advanceTimersByTime(SPIN_SAFETY_MS);
      });
      expect(screen.getByRole('status')).toHaveTextContent('La roue s’arrête sur');
      fireEvent.transitionEnd(screen.getByTestId('wheel-rotor'));
      expect(useCasinoStore.getState().tourIds.length).toBeGreaterThan(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('s’arrête aussitôt si le mouvement réduit est activé pendant le lancer', async () => {
    document.documentElement.dataset.motion = 'full';
    renderWheel(offline());
    fireEvent.click(spinButton());
    document.documentElement.dataset.motion = 'reduce';
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('La roue s’arrête sur'));
  });

  it('n’affiche jamais le récit d’un lancer précédent', async () => {
    document.documentElement.dataset.motion = 'reduce';
    const releases: ((response: Response) => void)[] = [];
    const fetchImpl = vi.fn(() => new Promise<Response>((resolve) => releases.push(resolve)));
    renderWheel(fetchImpl);
    await userEvent.click(spinButton());
    await userEvent.click(spinButton());
    const answer = (text: string) => ({ ok: true, json: async () => ({ text }) }) as Response;
    releases[1](answer('Récit du second lancer.'));
    expect(await screen.findByText('Récit du second lancer.')).toBeInTheDocument();
    releases[0](answer('Récit périmé.'));
    await act(async () => Promise.resolve());
    expect(screen.queryByText('Récit périmé.')).not.toBeInTheDocument();
  });

  it('« Visite à la roulette » rend toutes les cases égales malgré un profil marqué', async () => {
    useCasinoStore.setState({ interests: { [rooms[0].id]: 10 } });
    renderWheel(offline());
    const chances = () =>
      screen
        .getByRole('table', { name: /Chances de chaque salle/ })
        .querySelectorAll('tbody td:nth-of-type(1)');
    expect(new Set([...chances()].map((td) => td.textContent)).size).toBeGreaterThan(1);
    await userEvent.click(screen.getByRole('checkbox', { name: /Visite à la roulette/ }));
    expect(new Set([...chances()].map((td) => td.textContent)).size).toBe(1);
  });

  it('changer de mode efface la visite tirée avec d’autres chances', async () => {
    document.documentElement.dataset.motion = 'reduce';
    renderWheel(offline());
    await userEvent.click(spinButton());
    expect(screen.getByRole('link', { name: 'Commencer la visite' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: /Visite à la roulette/ }));
    expect(screen.queryByRole('link', { name: 'Commencer la visite' })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('toutes les salles ont la même chance');
  });

  it('ignore une fin de transition hors lancer', () => {
    renderWheel(offline());
    fireEvent.transitionEnd(screen.getByTestId('wheel-rotor'));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('permet de choisir la durée et explique le calcul sur demande', async () => {
    renderWheel(offline());
    await userEvent.selectOptions(screen.getByLabelText('Durée de la visite'), '45');
    expect(screen.getByLabelText('Durée de la visite')).toHaveValue('45');
    const why = screen.getByRole('button', { name: 'Pourquoi ces chances ?' });
    expect(why).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(why);
    expect(why).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('table', { name: 'Détail du calcul' })).toBeVisible();
  });

  it('n’a aucune violation d’accessibilité détectable', async () => {
    const { container } = renderWheel(offline());
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('outils de la roue', () => {
  it('nextRotation avance toujours et finit sur l’angle visé', () => {
    const next = nextRotation(725, 1890);
    expect(next).toBeGreaterThan(725 + 360);
    expect(next % 360).toBe(1890 % 360);
  });

  it('slicePath dessine un disque plein pour une case unique', () => {
    expect(slicePath({ startDeg: 0, endDeg: 360 })).toContain('A 100 100 0 1 1 0 100');
    expect(slicePath({ startDeg: 0, endDeg: 200 })).toContain(' 0 1 1 ');
    expect(slicePath({ startDeg: 0, endDeg: 90 })).toContain(' 0 0 1 ');
  });
});

describe('repli sur le gabarit en attente', () => {
  it('affiche « Fortuna compose » et le loader café Litha le temps de la réponse', { timeout: 10_000 }, async () => {
    document.documentElement.dataset.motion = 'reduce';
    let release: ((response: Response) => void) | undefined;
    const pending = new Promise<Response>((resolve) => {
      release = resolve;
    });
    renderWheel(vi.fn(() => pending));
    await userEvent.click(spinButton());
    expect(screen.getByText(/Fortuna compose le récit/)).toBeInTheDocument();
    await waitFor(() => expect(lithaDialog()?.open).toBe(true), { timeout: NARRATION_LOADER_DELAY_MS + 1_000 });
    release?.({ ok: false } as Response);
    await waitFor(() => expect(screen.getByText(/Récit du croupier/)).toBeInTheDocument(), { timeout: 4_000 });
    expect(lithaDialog()?.open).not.toBe(true);
  });
});
