/** Réglages d'accessibilité du visiteur et leur traduction en attributs sur `<html>` (lus par tokens.css). */

export interface A11yPreferences {
  /** Facteur de taille du texte (1 = 100 %). */
  textScale: number;
  highContrast: boolean;
  /** Lecture facilitée : interlignage, espacement des lettres et des mots augmentés. */
  easyReading: boolean;
  reducedMotion: boolean;
  /** Ouvre les cartels sur la version FALC (facile à lire et à comprendre). */
  easyReadByDefault: boolean;
  /** Lecture audio des cartels proposée (synthèse vocale du navigateur). */
  audio: boolean;
}

export const TEXT_SCALES = [1, 1.125, 1.25, 1.5, 1.75, 2] as const;
export const MIN_TEXT_SCALE = TEXT_SCALES[0];
export const MAX_TEXT_SCALE = TEXT_SCALES[TEXT_SCALES.length - 1];

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/** Préférence système « réduire les animations » (faux hors navigateur). */
export function systemPrefersReducedMotion(
  win: Pick<Window, 'matchMedia'> | undefined = globalThis.window,
): boolean {
  return typeof win?.matchMedia === 'function' && win.matchMedia(REDUCED_MOTION_QUERY).matches;
}

export function defaultA11yPreferences(
  reducedMotion = systemPrefersReducedMotion(),
): A11yPreferences {
  return {
    textScale: 1,
    highContrast: false,
    easyReading: false,
    reducedMotion,
    easyReadByDefault: false,
    audio: false,
  };
}

/** Ramène une taille de texte dans les bornes, sur le palier le plus proche. */
export function clampTextScale(value: number): number {
  if (!Number.isFinite(value)) {
    return MIN_TEXT_SCALE;
  }
  return TEXT_SCALES.reduce<number>(
    (best, step) => (Math.abs(step - value) < Math.abs(best - value) ? step : best),
    MIN_TEXT_SCALE,
  );
}

/** Palier suivant (+1) ou précédent (-1), borné. */
export function stepTextScale(current: number, direction: 1 | -1): number {
  const index = TEXT_SCALES.indexOf(clampTextScale(current) as (typeof TEXT_SCALES)[number]);
  const next = Math.min(TEXT_SCALES.length - 1, Math.max(0, index + direction));
  return TEXT_SCALES[next] ?? MIN_TEXT_SCALE;
}

/** Pose les attributs lus par `design/tokens.css` et `design/global.css`. */
export function applyA11yPreferences(
  preferences: A11yPreferences,
  root: HTMLElement = document.documentElement,
): void {
  root.style.setProperty('--text-scale', String(clampTextScale(preferences.textScale)));
  root.dataset.contrast = preferences.highContrast ? 'high' : 'normal';
  root.dataset.easyReading = String(preferences.easyReading);
  root.dataset.motion = preferences.reducedMotion ? 'reduce' : 'full';
}
