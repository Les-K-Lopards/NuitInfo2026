import { describe, expect, it, vi } from 'vitest';
import {
  applyA11yPreferences,
  clampTextScale,
  defaultA11yPreferences,
  MAX_TEXT_SCALE,
  MIN_TEXT_SCALE,
  stepTextScale,
  systemPrefersReducedMotion,
} from './preferences';

const fakeWindow = (matches: boolean) => ({
  matchMedia: vi.fn(() => ({ matches }) as MediaQueryList),
});

describe('systemPrefersReducedMotion', () => {
  it.each([true, false])('suit la préférence système (%s)', (matches) => {
    expect(systemPrefersReducedMotion(fakeWindow(matches))).toBe(matches);
  });

  it('vaut faux sans matchMedia', () => {
    expect(systemPrefersReducedMotion(undefined)).toBe(false);
    expect(systemPrefersReducedMotion({} as Pick<Window, 'matchMedia'>)).toBe(false);
  });
});

describe('defaultA11yPreferences', () => {
  it('reprend la préférence de mouvement et laisse le reste désactivé', () => {
    expect(defaultA11yPreferences(true)).toEqual({
      textScale: 1,
      highContrast: false,
      easyReading: false,
      reducedMotion: true,
      easyReadByDefault: false,
      audio: false,
    });
    expect(typeof defaultA11yPreferences().reducedMotion).toBe('boolean');
  });
});

describe('taille du texte', () => {
  it.each([
    [1.3, 1.25],
    [0.5, MIN_TEXT_SCALE],
    [9, MAX_TEXT_SCALE],
    [Number.NaN, MIN_TEXT_SCALE],
  ])('clampTextScale(%f) → %f', (value, expected) => {
    expect(clampTextScale(value)).toBe(expected);
  });

  it.each([
    [1, 1, 1.125],
    [1.125, -1, 1],
    [1, -1, 1],
    [2, 1, 2],
  ] as const)('stepTextScale(%f, %i) → %f', (current, direction, expected) => {
    expect(stepTextScale(current, direction)).toBe(expected);
  });
});

describe('applyA11yPreferences', () => {
  it('pose les attributs lus par les tokens', () => {
    const root = document.createElement('html');
    applyA11yPreferences(
      { ...defaultA11yPreferences(false), textScale: 1.5, highContrast: true, easyReading: true },
      root,
    );
    expect(root.style.getPropertyValue('--text-scale')).toBe('1.5');
    expect(root.dataset).toMatchObject({ contrast: 'high', easyReading: 'true', motion: 'full' });

    applyA11yPreferences(defaultA11yPreferences(true), root);
    expect(root.dataset).toMatchObject({
      contrast: 'normal',
      easyReading: 'false',
      motion: 'reduce',
    });
  });

  it('agit sur <html> par défaut', () => {
    applyA11yPreferences(defaultA11yPreferences(true));
    expect(document.documentElement.dataset.motion).toBe('reduce');
  });
});
