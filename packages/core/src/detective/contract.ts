import type { TypingSignals } from './types';

export type { Evidence, TypingSignals, Verdict } from './types';

/** Une question d'Argus, la réponse du visiteur et la façon dont elle a été tapée. */
export interface DetectiveTurn {
  question: string;
  answer: string;
  signals: TypingSignals;
}
