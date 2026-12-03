import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useA11yStore } from '../a11y/store';
import { useCoffeeLoader, type UseCoffeeLoaderOptions } from './useCoffeeLoader';

function shadow(): ShadowRoot | null {
  return document.querySelector('[data-litha-coffee-loader]')?.shadowRoot ?? null;
}

function text(selector: string): string | null | undefined {
  return shadow()?.querySelector(selector)?.textContent;
}

function setup(options: UseCoffeeLoaderOptions = {}) {
  return renderHook((props: UseCoffeeLoaderOptions) => useCoffeeLoader(props), { initialProps: options });
}

afterEach(() => {
  vi.useRealTimers();
});

describe('useCoffeeLoader', () => {
  it('ne crée rien avant open() et ignore les commandes', async () => {
    const { result } = setup();
    act(() => {
      result.current.setProgress(50);
      result.current.close();
    });
    await expect(result.current.complete()).resolves.toBeUndefined();
    expect(shadow()).toBeNull();
  });

  it('ouvre la modale avec les messages du contexte et suit la progression', () => {
    const { result, unmount } = setup({ context: 'casino' });
    act(() => result.current.open());
    expect(text('.lcl__title')).toBe('Fortuna réfléchit');
    expect(shadow()?.querySelector('[role="progressbar"]')?.hasAttribute('aria-valuenow')).toBe(false);
    act(() => result.current.setProgress(40));
    expect(shadow()?.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('40');
    act(() => result.current.close());
    expect(shadow()).toBeNull();
    unmount();
  });

  it('suit les dernières options à la réouverture et détruit la modale au démontage', () => {
    const { result, rerender, unmount } = setup({ context: 'argus', messages: { title: 'Titre forcé' } });
    act(() => result.current.open());
    expect(text('.lcl__title')).toBe('Titre forcé');
    act(() => result.current.close());
    rerender({ context: 'espace', drink: 'latte', progress: 10 });
    act(() => result.current.open());
    expect(text('.lcl__title')).toBe('L’aile de l’espace décolle');
    expect(shadow()?.querySelector('dialog')?.dataset.drink).toBe('latte');
    expect(shadow()?.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('10');
    act(() => result.current.open());
    unmount();
    expect(shadow()).toBeNull();
  });

  it('run() termine le loader après la tâche et renvoie son résultat', async () => {
    vi.useFakeTimers();
    const { result } = setup({ completeDelay: 100 });
    let pending: Promise<string> = Promise.resolve('');
    act(() => {
      pending = result.current.run(async (progress) => {
        progress.setProgress(70);
        return 'réponse';
      });
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
    await expect(pending).resolves.toBe('réponse');
    expect(shadow()).toBeNull();
  });

  it('run() ferme le loader et relance l’erreur de la tâche', async () => {
    const { result } = setup();
    await act(async () => {
      await expect(result.current.run(() => Promise.reject(new Error('panne')))).rejects.toThrow('panne');
    });
    expect(shadow()).toBeNull();
  });
});

describe('useCoffeeLoader — mouvement réduit du musée', () => {
  it('applique le réglage du site sauf choix explicite', () => {
    useA11yStore.getState().update({ reducedMotion: true });
    const { result, rerender, unmount } = setup();
    act(() => result.current.open());
    expect(shadow()?.querySelector('dialog')?.dataset.motion).toBe('reduced');
    act(() => result.current.close());
    rerender({ reducedMotion: 'never' });
    act(() => result.current.open());
    expect(shadow()?.querySelector('dialog')?.dataset.motion).toBe('full');
    unmount();
    useA11yStore.getState().reset();
  });
});

describe('useCoffeeLoader — run() avec openDelay', () => {
  it('n’ouvre pas la modale si la tâche finit avant le délai', async () => {
    vi.useFakeTimers();
    const { result } = setup();
    let pending: Promise<number> = Promise.resolve(0);
    act(() => {
      pending = result.current.run(
        () =>
          new Promise<number>((resolve) => {
            setTimeout(() => resolve(42), 100);
          }),
        { openDelay: 400 },
      );
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    await expect(pending).resolves.toBe(42);
    expect(shadow()).toBeNull();
  });

  it('ouvre la modale si la tâche dure plus longtemps que le délai', async () => {
    vi.useFakeTimers();
    const { result } = setup({ completeDelay: 50 });
    let pending: Promise<string> = Promise.resolve('');
    act(() => {
      pending = result.current.run(
        () =>
          new Promise<string>((resolve) => {
            setTimeout(() => resolve('verdict'), 1000);
          }),
        { openDelay: 400 },
      );
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    expect(shadow()?.querySelector('dialog')?.hasAttribute('open')).toBe(true);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(600);
    });
    await expect(pending).resolves.toBe('verdict');
    expect(shadow()).toBeNull();
  });

  it('relance l’erreur telle quelle', async () => {
    const { result } = setup();
    const failure = new Error('modération refusée');
    await act(async () => {
      await expect(result.current.run(() => Promise.reject(failure), { openDelay: 400 })).rejects.toBe(failure);
    });
    expect(shadow()).toBeNull();
  });
});
