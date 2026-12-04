// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { CopyBlock } from './CopyBlock';

const CODE = "import { CoffeeLoader } from 'litha-coffee-machine-loader';";

function stubClipboard(clipboard: Pick<Clipboard, 'writeText'> | undefined): void {
  vi.stubGlobal('navigator', { ...navigator, clipboard });
}

function renderBlock() {
  const view = render(<CopyBlock label="Installation" code={CODE} />);
  fireEvent.click(screen.getByRole('button', { name: 'Copier' }));
  return view;
}

describe('CopyBlock', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('affiche la légende et le code, sans violation axe', async () => {
    const { container } = render(<CopyBlock label="Installation" code={CODE} />);
    expect(screen.getByText('Installation')).toBeTruthy();
    expect(screen.getByText(CODE)).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('');
    const results = await axe(container);
    expect(results.violations).toEqual([]);
  });

  it('copie le code et annonce la réussite', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined);
    stubClipboard({ writeText });
    renderBlock();
    expect(writeText).toHaveBeenCalledWith(CODE);
    expect(await screen.findByText('Code copié dans le presse-papiers.')).toBeTruthy();
  });

  it.each([
    ['le presse-papiers refuse', () => stubClipboard({ writeText: () => Promise.reject(new Error('refus')) })],
    ['le presse-papiers est absent', () => stubClipboard(undefined)],
  ])('annonce un échec quand %s', async (_case, setup) => {
    setup();
    renderBlock();
    expect(await screen.findByText('Copie impossible : sélectionnez le code à la main.')).toBeTruthy();
  });
});
