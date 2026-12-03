export interface TypingSignals {
  msToFirstKey: number;
  msTotal: number;
  keystrokes: number;
  backspaces: number;
  pastes: number;
  pastedChars: number;
  tabSwitches: number;
  assistiveTech: boolean;
  /** Coefficient de variation des intervalles entre frappes. */
  pauseCv?: number;
}

export interface Evidence {
  id: string;
  /** Log-odds : positif = indice d'IA. */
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
