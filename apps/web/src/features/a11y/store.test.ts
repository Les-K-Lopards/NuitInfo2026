import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  defaultPreferences,
  prefersReducedMotion,
  selectPreferences,
  useA11yStore,
  useApplyA11yPreferences,
} from './store';

describe('useA11yStore', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    useA11yStore.getState().reset();
  });

  it('part de réglages sûrs : son coupé, texte normal', () => {
    expect(useA11yStore.getState()).toMatchObject({ textScale: 1, audio: false });
  });

  it('met à jour puis réinitialise les préférences', () => {
    useA11yStore.getState().update({ highContrast: true, textScale: 1.5 });
    expect(useA11yStore.getState()).toMatchObject({ highContrast: true, textScale: 1.5 });
    useA11yStore.getState().reset();
    expect(useA11yStore.getState().highContrast).toBe(false);
  });

  it('borne la taille du texte', () => {
    useA11yStore.getState().update({ textScale: 12 });
    expect(useA11yStore.getState().textScale).toBe(2);
  });

  it('persiste les réglages dans le navigateur', () => {
    useA11yStore.getState().update({ easyReading: true });
    expect(window.localStorage.getItem('mnemosyne-a11y')).toContain('"easyReading":true');
  });

  it.each([true, false])('suit la préférence système de mouvement réduit (%s)', (matches) => {
    vi.stubGlobal('matchMedia', () => ({ matches }));
    expect(prefersReducedMotion()).toBe(matches);
    expect(defaultPreferences().reducedMotion).toBe(matches);
  });

  it('isole les préférences des actions', () => {
    expect(Object.keys(selectPreferences(useA11yStore.getState())).sort()).toEqual([
      'audio',
      'easyReadByDefault',
      'easyReading',
      'highContrast',
      'reducedMotion',
      'textScale',
    ]);
  });
});

describe('useApplyA11yPreferences', () => {
  it('applique les réglages sur <html> puis suit leurs changements', () => {
    const { unmount } = renderHook(() => useApplyA11yPreferences());
    const root = document.documentElement;
    expect(root.dataset.contrast).toBe('normal');
    useA11yStore.getState().update({ highContrast: true, textScale: 1.25 });
    expect(root.dataset.contrast).toBe('high');
    expect(root.style.getPropertyValue('--text-scale')).toBe('1.25');
    unmount();
    useA11yStore.getState().update({ highContrast: false });
    expect(root.dataset.contrast).toBe('high');
  });
});
