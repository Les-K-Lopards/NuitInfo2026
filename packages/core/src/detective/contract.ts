/**
 * Types du contrat détective (CONTRACTS.md §2), en attendant `types.ts` du scaffold.
 * Après intégration du scaffold, ce fichier ré-exportera simplement `./types`.
 */
export interface TypingSignals {
  msToFirstKey: number;
  msTotal: number;
  keystrokes: number;
  backspaces: number;
  pastes: number;
  pastedChars: number;
  tabSwitches: number;
  assistiveTech: boolean;
}

export interface Evidence {
  id: string;
  /** log-odds, positif = IA */
  weight: number;
  reason: string;
  quote?: string;
}

export interface Verdict {
  label: 'humain' | 'ia' | 'indecis';
  probabilityAi: number;
  reasons: string[];
  limits: string[];
}

/** Extension optionnelle proposée à claude-3 : coefficient de variation des intervalles entre frappes. */
export type ExtendedTypingSignals = TypingSignals & { pauseCv?: number };

export interface DetectiveTurn {
  question: string;
  answer: string;
  signals: ExtendedTypingSignals;
}
