import type { DetectiveTurn } from './contract';
import { turnOf } from './evidence';
import type { Evidence, Verdict } from './types';

export interface ReportInput {
  turns: readonly DetectiveTurn[];
  evidence: readonly Evidence[];
  probabilityAi: number;
  verdict?: Verdict;
  /** Date lisible de l'interrogatoire (fournie par l'appelant : le moteur reste pur). */
  date: string;
  /** Réplique finale d'Argus, si l'interrogatoire est allé au bout. */
  closing?: string;
}

const VERDICT_TITLES: Readonly<Record<Verdict['label'], string>> = {
  humain: 'Humain',
  ia: 'IA',
  indecis: 'Indécis',
};

export const percent = (p: number): string => `${Math.round(p * 100)} %`;

/** Cite un texte libre en bloc Markdown : chaque ligne préfixée, rien ne peut devenir un titre ou un lien actif. */
export function quoteBlock(text: string): string {
  const body = text.trim().length === 0 ? '(silence)' : text.trim();
  return body
    .split('\n')
    .map((line) => `> ${line.replaceAll('<', '&lt;')}`)
    .join('\n');
}

const signed = (w: number): string => (w > 0 ? `+${w.toFixed(2)}` : w.toFixed(2));

function evidenceLines(evidence: readonly Evidence[]): string[] {
  return evidence.map((e) => `- ${signed(e.weight)} — ${e.reason}`);
}

function turnSection(turn: DetectiveTurn, n: number, evidence: readonly Evidence[]): string[] {
  const own = evidence.filter((e) => turnOf(e) === n);
  return [
    `### Réponse ${n}`,
    '',
    `**Argus :** ${turn.question.trim()}`,
    '',
    quoteBlock(turn.answer),
    '',
    ...(own.length > 0 ? ['Indices relevés :', ...evidenceLines(own)] : ['Aucun indice relevé.']),
    '',
  ];
}

function verdictSection(verdict: Verdict | undefined, probabilityAi: number): string[] {
  if (!verdict) return ['## Verdict', '', `Interrogatoire interrompu avant le verdict (probabilité d’IA à ce stade : ${percent(probabilityAi)}).`, ''];
  return [
    '## Verdict',
    '',
    `**${VERDICT_TITLES[verdict.label]}** — probabilité d’être une IA : **${percent(verdict.probabilityAi)}**`,
    '',
    'Raisons principales :',
    ...verdict.reasons.map((r) => `1. ${r}`),
    '',
    'Limites reconnues :',
    ...verdict.limits.map((l) => `- ${l}`),
    '',
  ];
}

/** Procès-verbal Markdown complet d'un interrogatoire d'Argus (export visiteur, livrable jury). */
export function buildReport(input: ReportInput): string {
  const global = input.evidence.filter((e) => turnOf(e) === 0);
  return [
    '# Procès-verbal d’interrogatoire — Argus, physionomiste du Casino du Temps',
    '',
    `Date : ${input.date} · Réponses : ${input.turns.length}`,
    '',
    ...verdictSection(input.verdict, input.probabilityAi),
    '## Interrogatoire',
    '',
    ...input.turns.flatMap((turn, i) => turnSection(turn, i + 1, input.evidence)),
    ...(global.length > 0 ? ['## Indices sur l’ensemble', '', ...evidenceLines(global), ''] : []),
    ...(input.closing ? ['## Dernier mot d’Argus', '', input.closing, ''] : []),
    '---',
    'Méthode : indices pondérés en log-odds (positif = IA), agrégés de façon bayésienne naïve à partir de 50 / 50. Estimation, pas preuve.',
    '',
  ].join('\n');
}
