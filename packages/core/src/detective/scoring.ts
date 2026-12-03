import type { DetectiveTurn, Evidence, Verdict } from './contract';
import { applyRules, toEvidence, type Rule } from './evidence';
import { coefficientOfVariation, endsWithPunctuation, mean, startsUpper, words } from './text';
import { extractTextEvidence } from './textFeatures';
import { extractTypingEvidence } from './typingFeatures';
import { AI_THRESHOLD, HUMAN_THRESHOLD, TEMPERATURE, TURN_CAP, WEIGHTS } from './weights';

/** Ramène la somme des poids d'une réponse dans [-TURN_CAP, TURN_CAP] : une réponse ne décide pas seule. */
export function capTurn(evidence: readonly Evidence[]): Evidence[] {
  const total = logOdds(evidence);
  if (Math.abs(total) <= TURN_CAP) return [...evidence];
  const scale = TURN_CAP / Math.abs(total);
  return evidence.map((e) => ({ ...e, weight: Math.round(e.weight * scale * 100) / 100 }));
}

/** Tous les indices d'une réponse (numérotée à partir de 1). */
export function analyzeTurn(turn: DetectiveTurn, n: number): Evidence[] {
  return capTurn([...extractTextEvidence(turn.answer, n), ...extractTypingEvidence(turn.signals, turn.answer, n)]);
}

const answered = (turns: readonly DetectiveTurn[]): string[] =>
  turns.map((t) => t.answer.trim()).filter((a) => a.length > 0);

const uniformLengthRule: Rule<readonly DetectiveTurn[]> = (turns) => {
  const counts = answered(turns).map((a) => words(a).length);
  if (counts.length < 3 || mean(counts) < 15 || coefficientOfVariation(counts) >= 0.25) return null;
  return {
    key: 'uniform-lengths',
    weight: WEIGHTS.uniformLengths,
    label: `toutes les réponses font à peu près ${Math.round(mean(counts))} mots, une régularité de métronome`,
  };
};

const constantRigorRule: Rule<readonly DetectiveTurn[]> = (turns) => {
  const answers = answered(turns);
  if (answers.length < 4 || !answers.every((a) => startsUpper(a) && endsWithPunctuation(a))) return null;
  return {
    key: 'constant-rigor',
    weight: WEIGHTS.constantRigor,
    label: `${answers.length} réponses sur ${answers.length} commencent par une majuscule et finissent par un point`,
  };
};

const SESSION_RULES: readonly Rule<readonly DetectiveTurn[]>[] = [uniformLengthRule, constantRigorRule];

/** Indices qui portent sur l'ensemble de l'interrogatoire (id « clé:0 »). */
export function sessionEvidence(turns: readonly DetectiveTurn[]): Evidence[] {
  return applyRules(SESSION_RULES, turns).map((hit) => {
    const e = toEvidence(hit, 0);
    return { ...e, reason: e.reason.replace('Réponse 0', 'Sur l’ensemble') };
  });
}

export function logOdds(evidence: readonly Evidence[]): number {
  return evidence.reduce((sum, e) => sum + e.weight, 0);
}

/** Agrégation bayésienne naïve : a priori 50 / 50, somme des log-odds tempérée, puis sigmoïde. */
export function probabilityFromEvidence(evidence: readonly Evidence[]): number {
  const p = 1 / (1 + Math.exp(-TEMPERATURE * logOdds(evidence)));
  return Math.round(p * 1000) / 1000;
}

export function labelFor(probabilityAi: number): Verdict['label'] {
  if (probabilityAi >= AI_THRESHOLD) return 'ia';
  if (probabilityAi <= HUMAN_THRESHOLD) return 'humain';
  return 'indecis';
}

const byStrength = (a: Evidence, b: Evidence): number => Math.abs(b.weight) - Math.abs(a.weight);

/** Les 3 indices qui portent le verdict ; pour « indécis », le meilleur de chaque camp d'abord. */
export function topReasons(evidence: readonly Evidence[], label: Verdict['label']): string[] {
  const sorted = [...evidence].sort(byStrength);
  if (label === 'ia') return sorted.filter((e) => e.weight > 0).slice(0, 3).map((e) => e.reason);
  if (label === 'humain') return sorted.filter((e) => e.weight < 0).slice(0, 3).map((e) => e.reason);
  const bestAi = sorted.find((e) => e.weight > 0);
  const bestHuman = sorted.find((e) => e.weight < 0);
  const heads = [bestAi, bestHuman].filter((e): e is Evidence => e !== undefined);
  const rest = sorted.filter((e) => !heads.includes(e));
  return [...heads, ...rest].slice(0, 3).map((e) => e.reason);
}

export interface VerdictContext {
  answers: number;
  assistiveTech: boolean;
  early: boolean;
  /** Au moins une frappe clavier enregistrée sur l'ensemble des réponses. */
  typingObserved: boolean;
}

const BASE_LIMITS = [
  'Estimation d’un modèle naïf qui suppose les indices indépendants : c’est un faisceau de présomptions, pas une preuve.',
  'Un humain qui écrit avec soin, ou une IA à qui l’on demande d’imiter les fautes, peut tromper ces indices.',
];

export function verdictLimits(evidence: readonly Evidence[], label: Verdict['label'], ctx: VerdictContext): string[] {
  const limits = [...BASE_LIMITS];
  const forAi = evidence.filter((e) => e.weight > 0).reduce((s, e) => s + e.weight, 0);
  const forHuman = -evidence.filter((e) => e.weight < 0).reduce((s, e) => s + e.weight, 0);
  if (forAi >= 1.5 && forHuman >= 1.5) {
    limits.push(`Indices contradictoires : ${forAi.toFixed(1)} points pour l’IA contre ${forHuman.toFixed(1)} pour l’humain.`);
  }
  if (label === 'indecis') limits.push('Probabilité trop proche de 50 % pour trancher honnêtement : je préfère l’avouer.');
  if (ctx.assistiveTech) limits.push('Aide technique déclarée : les indices de frappe ont compté trois fois moins.');
  if (ctx.early) limits.push(`Verdict rendu dès la réponse ${ctx.answers}, faute de doute raisonnable : quelques questions de plus auraient pu nuancer.`);
  if (!ctx.typingObserved) limits.push('Aucun signal de frappe exploitable : seul le texte a été jugé.');
  return limits;
}

export function buildVerdict(evidence: readonly Evidence[], ctx: VerdictContext): Verdict {
  const probabilityAi = probabilityFromEvidence(evidence);
  const label = labelFor(probabilityAi);
  return { label, probabilityAi, reasons: topReasons(evidence, label), limits: verdictLimits(evidence, label, ctx) };
}
