import { afterEach, describe, expect, it, vi } from 'vitest';
import { defaultPreferences, prefersReducedMotion, useA11yStore } from './store';

describe('useA11yStore', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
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

  it.each([true, false])('suit la préférence système de mouvement réduit (%s)', (matches) => {
    vi.stubGlobal('matchMedia', () => ({ matches }));
    expect(prefersReducedMotion()).toBe(matches);
    expect(defaultPreferences().reducedMotion).toBe(matches);
  });
});
