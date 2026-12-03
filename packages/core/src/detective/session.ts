import type { DetectiveTurn, Evidence, Verdict } from './contract';
import { analyzeTurn, buildVerdict, dampRepeats, probabilityFromEvidence, sessionEvidence } from './scoring';
import { EARLY_CERTAINTY, MAX_TURNS, MIN_TURNS } from './weights';

export interface Assessment {
  evidence: Evidence[];
  probabilityAi: number;
  done: boolean;
  verdict?: Verdict;
}

/** Verdict automatique à 8 réponses, ou dès 5 si la probabilité sort de [1 - seuil, seuil]. */
export function shouldConclude(answers: number, probabilityAi: number): boolean {
  if (answers >= MAX_TURNS) return true;
  if (answers < MIN_TURNS) return false;
  return probabilityAi >= EARLY_CERTAINTY || probabilityAi <= 1 - EARLY_CERTAINTY;
}

/** Indices du moteur seul (texte, frappe, ensemble) sur les 8 premières réponses. */
export function heuristicEvidence(allTurns: readonly DetectiveTurn[]): Evidence[] {
  const turns = allTurns.slice(0, MAX_TURNS);
  return [...dampRepeats(turns.flatMap((turn, i) => analyzeTurn(turn, i + 1))), ...sessionEvidence(turns)];
}

/**
 * Évaluation sans état de tout l'interrogatoire (utilisée telle quelle par `/api/detective/turn`) :
 * seules les 8 premières réponses comptent. `extra` = indices venus d'ailleurs (juge LLM), déjà plafonnés.
 */
export function assess(allTurns: readonly DetectiveTurn[], extra: readonly Evidence[] = []): Assessment {
  const turns = allTurns.slice(0, MAX_TURNS);
  const evidence = [...heuristicEvidence(turns), ...extra];
  const probabilityAi = probabilityFromEvidence(evidence);
  const done = shouldConclude(turns.length, probabilityAi);
  if (!done) return { evidence, probabilityAi, done };
  const verdict = buildVerdict(evidence, {
    answers: turns.length,
    assistiveTech: turns.some((t) => t.signals.assistiveTech),
    early: turns.length < MAX_TURNS,
    typingObserved: turns.some((t) => t.signals.keystrokes > 0),
  });
  return { evidence, probabilityAi, done, verdict };
}

export type Phase = 'interrogating' | 'concluded' | 'quit';

export interface Interrogation {
  phase: Phase;
  turns: DetectiveTurn[];
  assessment: Assessment;
}

export function startInterrogation(): Interrogation {
  return { phase: 'interrogating', turns: [], assessment: { evidence: [], probabilityAi: 0.5, done: false } };
}

/** Enregistre une réponse ; sans effet une fois l'interrogatoire conclu ou quitté. */
export function recordAnswer(state: Interrogation, turn: DetectiveTurn): Interrogation {
  if (state.phase !== 'interrogating') return state;
  const turns = [...state.turns, turn];
  const assessment = assess(turns);
  return { phase: assessment.done ? 'concluded' : 'interrogating', turns, assessment };
}

/** Le visiteur peut quitter à tout moment, sans verdict ni pénalité. */
export function quitInterrogation(state: Interrogation): Interrogation {
  if (state.phase !== 'interrogating') return state;
  return { ...state, phase: 'quit' };
}

export function remainingAnswers(state: Interrogation): { min: number; max: number } {
  const n = state.turns.length;
  return { min: Math.max(0, MIN_TURNS - n), max: Math.max(0, MAX_TURNS - n) };
}
