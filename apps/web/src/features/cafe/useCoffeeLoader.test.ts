import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useA11yStore } from '../a11y/store';
import { useCoffeeLoader, type UseCoffeeLoaderOptions } from './useCoffeeLoader';

function dialog(): HTMLDialogElement | null | undefined {
  return document.querySelector('[data-litha-coffee-loader]')?.shadowRoot?.querySelector('dialog');
}

function openWith(options: UseCoffeeLoaderOptions) {
  const view = renderHook((props: UseCoffeeLoaderOptions) => useCoffeeLoader(props), { initialProps: options });
  act(() => view.result.current.open());
  return view;
}

afterEach(() => {
  useA11yStore.getState().reset();
});

describe('useCoffeeLoader du musée', () => {
  it.each([
    [{ context: 'casino' }, 'Fortuna réfléchit'],
    [{ context: 'espace' }, 'L’aile de l’espace décolle'],
    [{}, 'Votre café se prépare'],
    [{ context: 'argus', messages: { title: 'Titre forcé' } }, 'Titre forcé'],
  ] as const)('applique les messages du contexte %o', (options, title) => {
    const { unmount } = openWith(options);
    expect(dialog()?.querySelector('.lcl__title')?.textContent).toBe(title);
    unmount();
  });

  it('applique le réglage « mouvement réduit » du musée sauf choix explicite', () => {
    useA11yStore.getState().update({ reducedMotion: true });
    const { result, rerender, unmount } = openWith({});
    expect(dialog()?.dataset.motion).toBe('reduced');
    act(() => result.current.close());
    rerender({ reducedMotion: 'never' });
    act(() => result.current.open());
    expect(dialog()?.dataset.motion).toBe('full');
    unmount();
  });
});
