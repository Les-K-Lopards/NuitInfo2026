import { useEffect } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  applyA11yPreferences,
  clampTextScale,
  defaultA11yPreferences,
  systemPrefersReducedMotion,
  type A11yPreferences,
} from './preferences';

export type { A11yPreferences } from './preferences';

interface A11yState extends A11yPreferences {
  update(changes: Partial<A11yPreferences>): void;
  reset(): void;
}

/** Préférence système « réduire les animations ». */
export function prefersReducedMotion(): boolean {
  return systemPrefersReducedMotion();
}

/** Réglages par défaut : son coupé, texte normal, mouvement selon le système. */
export function defaultPreferences(): A11yPreferences {
  return defaultA11yPreferences(prefersReducedMotion());
}

function sanitize(changes: Partial<A11yPreferences>): Partial<A11yPreferences> {
  return changes.textScale === undefined
    ? changes
    : { ...changes, textScale: clampTextScale(changes.textScale) };
}

/** Réglages d'accessibilité du visiteur, mémorisés dans son navigateur (clé `mnemosyne-a11y`). */
export const useA11yStore = create<A11yState>()(
  persist(
    (set) => ({
      ...defaultPreferences(),
      update: (changes) => set(sanitize(changes)),
      reset: () => set(defaultPreferences()),
    }),
    { name: 'mnemosyne-a11y' },
  ),
);

/** Sélection des seules préférences (sans les actions). */
export function selectPreferences(state: A11yPreferences): A11yPreferences {
  const { textScale, highContrast, easyReading, reducedMotion, easyReadByDefault, audio } = state;
  return { textScale, highContrast, easyReading, reducedMotion, easyReadByDefault, audio };
}

/** Applique les réglages sur `<html>` maintenant et à chaque changement (monté une fois par le Layout). */
export function useApplyA11yPreferences(): void {
  useEffect(() => {
    applyA11yPreferences(selectPreferences(useA11yStore.getState()));
    return useA11yStore.subscribe((state) => applyA11yPreferences(selectPreferences(state)));
  }, []);
}
