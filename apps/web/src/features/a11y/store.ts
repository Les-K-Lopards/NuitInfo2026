import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface A11yPreferences {
  textScale: number;
  highContrast: boolean;
  easyReading: boolean;
  reducedMotion: boolean;
  easyReadByDefault: boolean;
  audio: boolean;
}

interface A11yState extends A11yPreferences {
  update(changes: Partial<A11yPreferences>): void;
  reset(): void;
}

export function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function defaultPreferences(): A11yPreferences {
  return {
    textScale: 1,
    highContrast: false,
    easyReading: false,
    reducedMotion: prefersReducedMotion(),
    easyReadByDefault: false,
    audio: false,
  };
}

export const useA11yStore = create<A11yState>()(
  persist(
    (set) => ({
      ...defaultPreferences(),
      update: (changes) => set(changes),
      reset: () => set(defaultPreferences()),
    }),
    { name: 'mnemosyne-a11y' },
  ),
);
