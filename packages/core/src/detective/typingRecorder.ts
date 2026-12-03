import type { TypingSignals } from './types';
import { coefficientOfVariation } from './text';

/** Touches qui ne produisent pas de texte : elles ne comptent pas comme frappes. */
const IGNORED_KEYS = new Set(['Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock', 'Tab', 'Escape', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);
/** Au-delà, la pause est une réflexion, pas un rythme de frappe. */
const MAX_INTERVAL_MS = 5000;
const MIN_INTERVALS = 10;

export interface TypingRecorder {
  keyDown(key: string, at: number): void;
  paste(chars: number): void;
  tabHidden(): void;
  snapshot(at: number, assistiveTech: boolean): TypingSignals;
}

/**
 * Enregistre la façon dont une réponse est tapée, sans jamais garder les touches elles-mêmes :
 * seulement des compteurs et des intervalles. `shownAt` = moment où la question s'affiche.
 */
export function createTypingRecorder(shownAt: number): TypingRecorder {
  let firstKeyAt: number | undefined;
  let lastKeyAt: number | undefined;
  const intervals: number[] = [];
  let keystrokes = 0;
  let backspaces = 0;
  let pastes = 0;
  let pastedChars = 0;
  let tabSwitches = 0;

  return {
    keyDown(key, at) {
      if (IGNORED_KEYS.has(key)) return;
      keystrokes += 1;
      if (key === 'Backspace' || key === 'Delete') backspaces += 1;
      firstKeyAt ??= at;
      if (lastKeyAt !== undefined && at - lastKeyAt <= MAX_INTERVAL_MS) intervals.push(at - lastKeyAt);
      lastKeyAt = at;
    },
    paste(chars) {
      pastes += 1;
      pastedChars += Math.max(0, chars);
    },
    tabHidden() {
      tabSwitches += 1;
    },
    snapshot(at, assistiveTech) {
      const msTotal = Math.max(0, at - shownAt);
      const signals: TypingSignals = {
        msToFirstKey: firstKeyAt === undefined ? msTotal : Math.max(0, firstKeyAt - shownAt),
        msTotal,
        keystrokes,
        backspaces,
        pastes,
        pastedChars,
        tabSwitches,
        assistiveTech,
      };
      if (intervals.length >= MIN_INTERVALS) signals.pauseCv = Math.round(coefficientOfVariation(intervals) * 100) / 100;
      return signals;
    },
  };
}
