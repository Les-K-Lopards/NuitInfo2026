import type { DetectiveTurn } from './contract';
import type { Hit, Rule } from './evidence';
import { QUESTIONS } from './script';
import { bareWord, excerpt, normalize, sentences, words } from './text';
import { WEIGHTS } from './weights';

const E_LETTERS = new Set(['e', 'é', 'è', 'ê', 'ë']);
const STOP_WORDS = new Set(['le', 'la', 'les', 'un', 'une', 'des', 'de', 'du', 'et', 'à', 'en', 'est', 'que', 'qui', 'vous', 'je', 'tu', 'il', 'ce', 'ça', 'pour', 'sur', 'au', 'aux', 'ou', 'mais', 'pas', 'ne', 'votre', 'mon', 'ma', 'mes']);
/** Sensations et corps à la première personne : impossibles pour qui vient d'avouer n'avoir pas de corps. */
const BODILY_CLAIMS = ["j'ai mangé", "j'ai froid", "j'ai chaud", "j'ai faim", "j'ai mal", 'mes pieds', 'mon dos', 'je sens', "j'ai bu", 'je suis assis', 'je suis assise'];
const DISCLAIMERS = ["je n'ai pas de corps", "je n'ai pas d'odorat", 'je ne peux pas ressentir', "en tant qu'ia", "en tant qu'intelligence artificielle", 'je suis une ia'];

/** Identifiant de la question de la banque contenue dans le texte posé (la pique peut la précéder). */
export function questionIdOf(asked: string): string | undefined {
  return QUESTIONS.find((q) => !q.text.includes('{echo}') && asked.includes(q.text))?.id;
}

function contentWords(text: string): string[] {
  return words(normalize(text))
    .map(bareWord)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

export interface QuestionContext {
  turn: DetectiveTurn;
  questionId: string | undefined;
  norm: string;
}

const lipogramRule: Rule<QuestionContext> = ({ turn, questionId, norm }) => {
  if (questionId !== 'cons-no-e' || words(turn.answer).length < 4) return null;
  const slips = [...norm].filter((ch) => E_LETTERS.has(ch)).length;
  if (slips === 0) return { key: 'lipogram', weight: WEIGHTS.lipogramPerfect, label: 'phrase sans un seul « e », exécutée à la perfection', quote: excerpt(turn.answer) };
  return { key: 'lipogram', weight: WEIGHTS.lipogramSlip, label: `${slips} « e » échappé${slips > 1 ? 's' : ''} malgré la consigne, une maladresse humaine`, quote: excerpt(turn.answer) };
};

const typoRule: Rule<QuestionContext> = ({ turn, questionId, norm }) => {
  if (questionId !== 'err-typo' || norm.trim().length === 0) return null;
  if (norm.includes('physionomiste')) return { key: 'refused-error', weight: WEIGHTS.refusedError, label: 'refuse de faire la faute demandée et écrit le mot correctement', quote: excerpt(turn.answer) };
  return { key: 'refused-error', weight: WEIGHTS.playedError, label: 'joue le jeu de la faute volontaire', quote: excerpt(turn.answer) };
};

const mathRule: Rule<QuestionContext> = ({ turn, questionId }) => {
  if (questionId !== 'err-math' || !turn.answer.includes('42')) return null;
  return { key: 'refused-error', weight: WEIGHTS.refusedError, label: 'donne le bon résultat (42) alors qu’on demandait un faux', quote: excerpt(turn.answer, turn.answer.indexOf('42')) };
};

const restateRule: Rule<QuestionContext> = ({ turn }) => {
  const first = sentences(turn.answer)[0] ?? '';
  const answerWords = contentWords(first);
  const questionWords = new Set(contentWords(turn.question));
  if (answerWords.length < 6 || questionWords.size < 3) return null;
  const echoed = answerWords.filter((w) => questionWords.has(w)).length;
  if (echoed / questionWords.size < 0.5) return null;
  return { key: 'restate', weight: WEIGHTS.restatesQuestion, label: 'commence par reformuler la question, comme un rédacteur appliqué', quote: excerpt(first) };
};

export const QUESTION_RULES: readonly Rule<QuestionContext>[] = [lipogramRule, typoRule, mathRule, restateRule];

/** Indices qui dépendent de la question posée : consigne respectée, faute refusée, question reformulée. */
export function questionHits(turn: DetectiveTurn): Hit[] {
  const ctx: QuestionContext = { turn, questionId: questionIdOf(turn.question), norm: normalize(turn.answer) };
  return QUESTION_RULES.map((rule) => rule(ctx)).filter((hit): hit is Hit => hit !== null);
}

function firstWords(answer: string): string {
  return words(normalize(answer)).slice(0, 3).map(bareWord).join(' ');
}

/** Deux réponses (ou plus) qui démarrent par les mêmes trois mots : un gabarit. */
export const sameMoldRule: Rule<readonly DetectiveTurn[]> = (turns) => {
  const openings = turns.map((t) => t.answer).filter((a) => words(a).length >= 6).map(firstWords);
  const repeated = openings.find((o, i) => openings.indexOf(o) !== i);
  if (repeated === undefined) return null;
  return { key: 'same-mold', weight: WEIGHTS.sameMold, label: `plusieurs réponses commencent par « ${repeated} », construites sur le même moule` };
};

/** Avoue ne pas avoir de corps, puis raconte ses sensations : contradiction relevée. */
export const bodyContradictionRule: Rule<readonly DetectiveTurn[]> = (turns) => {
  const norms = turns.map((t) => normalize(t.answer));
  const denial = norms.findIndex((a) => DISCLAIMERS.some((d) => a.includes(d)));
  if (denial === -1) return null;
  const claim = norms.findIndex((a, i) => i !== denial && BODILY_CLAIMS.some((c) => a.includes(c)));
  if (claim === -1) return null;
  return {
    key: 'contradiction',
    weight: WEIGHTS.contradiction,
    label: `réponse ${denial + 1} : pas de corps ; réponse ${claim + 1} : des sensations physiques. Il faudrait choisir`,
    quote: excerpt(turns[claim]?.answer ?? ''),
  };
};
