import type { DetectiveTurn, Evidence } from './contract';
import { turnOf } from './evidence';
import type { Assessment } from './session';
import { NEUTRAL_TAUNTS, OPENING, QUESTIONS, STRATEGY_ORDER, TAUNTS, VERDICT_LINES, type ScriptedQuestion } from './script';
import { words } from './text';

const ECHO_MAX = 40;

/** Graine déterministe (FNV-1a 32 bits) tirée des réponses : même interrogatoire, même mise en scène. */
export function seedFrom(turns: readonly DetectiveTurn[]): number {
  let hash = 0x811c9dc5;
  for (const turn of turns) {
    for (let i = 0; i < turn.answer.length; i += 1) {
      hash ^= turn.answer.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
  }
  return hash;
}

function pickAt<T>(items: readonly T[], seed: number): T | undefined {
  return items.length === 0 ? undefined : items[seed % items.length];
}

/** Coupe proprement à la frontière d'un mot. */
export function shorten(text: string, max = ECHO_MAX): string {
  const flat = text.replaceAll('\n', ' ').trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max);
  const space = cut.lastIndexOf(' ');
  return `${(space > max / 2 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

const keyOf = (e: Evidence): string => e.id.slice(0, e.id.lastIndexOf(':'));

function tauntsFor(e: Evidence): readonly string[] | undefined {
  const key = keyOf(e);
  return TAUNTS[`${key}${e.weight > 0 ? '+' : '-'}`] ?? TAUNTS[key];
}

/**
 * Pique sur l'indice le plus fort de la dernière réponse, en citant la réponse si le texte le prévoit.
 * `said` = répliques déjà dites : Argus ne ressert pas deux fois la même pique.
 */
export function pickTaunt(evidence: readonly Evidence[], turn: number, seed: number, said: readonly string[] = []): string {
  const fresh = (text: string): boolean => !said.some((s) => s.includes(text));
  const candidates = evidence.filter((e) => turnOf(e) === turn).sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight));
  for (const e of candidates) {
    const options = (tauntsFor(e) ?? []).map((t) => t.replaceAll('{quote}', shorten(e.quote ?? ''))).filter(fresh);
    const taunt = pickAt(options, seed);
    if (taunt !== undefined) return taunt;
  }
  return pickAt(NEUTRAL_TAUNTS.filter(fresh), seed) ?? pickAt(NEUTRAL_TAUNTS, seed) ?? '';
}

function echoSource(turns: readonly DetectiveTurn[], seed: number): string | undefined {
  const usable = turns.map((t) => t.answer).filter((a) => words(a).length >= 3);
  const chosen = pickAt(usable, seed);
  return chosen === undefined ? undefined : shorten(chosen);
}

/** Question suivante : stratégie selon le rang, jamais une question déjà posée, rappel d'une réponse antérieure. */
export function pickQuestion(turns: readonly DetectiveTurn[], seed: number): ScriptedQuestion {
  const wasAsked = (text: string): boolean => turns.some((t) => t.question.includes(text));
  const echo = echoSource(turns, seed);
  for (let offset = 0; offset < STRATEGY_ORDER.length; offset += 1) {
    const strategy = STRATEGY_ORDER[(turns.length + offset) % STRATEGY_ORDER.length];
    if (strategy === 'rappel' && echo === undefined) continue;
    const pool = QUESTIONS.filter((q) => q.strategy === strategy)
      .map((q) => ({ ...q, text: q.text.replaceAll('{echo}', echo ?? '') }))
      .filter((q) => !wasAsked(q.text));
    const question = pickAt(pool, seed);
    if (question !== undefined) return question;
  }
  return { id: 'fallback', strategy: 'meta', text: 'Dites-moi quelque chose que vous n’avez encore jamais dit à personne.' };
}

export interface ArgusLine {
  /** Ce qu'Argus dit : pique puis question, ou pique puis verdict. */
  reply: string;
  taunt: string;
  question?: ScriptedQuestion;
}

/** Réplique hors ligne d'Argus à partir de l'interrogatoire et de son évaluation (sans état). */
export function offlineLine(turns: readonly DetectiveTurn[], assessment: Assessment): ArgusLine {
  const seed = seedFrom(turns);
  if (turns.length === 0) {
    const question = pickQuestion(turns, seed);
    return { reply: `${OPENING} ${question.text}`, taunt: '', question };
  }
  const taunt = pickTaunt(assessment.evidence, turns.length, seed, turns.map((t) => t.question));
  if (assessment.verdict) return { reply: `${taunt} ${VERDICT_LINES[assessment.verdict.label]}`, taunt };
  const question = pickQuestion(turns, seed);
  return { reply: `${taunt} ${question.text}`, taunt, question };
}
