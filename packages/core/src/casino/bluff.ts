/**
 * Vrai ou Bluff contre Fortuna : entraîner l'esprit critique face aux IA qui « hallucinent ».
 *
 * - Tirage : une archive réelle et sourcée (ère 2006–2026) ou un bluff, à difficulté adaptée (Elo).
 * - Mise de 1 à 5 = niveau de confiance annoncé (55 % à 95 %). Le gain suit une **règle de score
 *   propre** (calquée sur le score de Brier) : le visiteur gagne le plus, en moyenne, en annonçant sa
 *   vraie confiance. Se croire sûr à tort (surconfiance) coûte cher ; c'est la leçon face aux IA.
 */
import type { BluffCard, Exhibit, Source } from '../museum/types';
import type { Rng } from '../shared/rng';
import { pickWeightedIndex } from './wheel';

export type Verdict = 'vrai' | 'bluff';

export interface BluffRoundCard {
  id: string;
  truth: Verdict;
  title: string;
  year: number;
  claim: string;
  /** Explication révélée après la réponse. */
  explanation: string;
  /** Œuvre réelle à consulter (la carte elle-même ou celle que le bluff détourne). */
  exhibitId?: string;
  sources: Source[];
}

export function cardFromExhibit(exhibit: Exhibit): BluffRoundCard {
  return {
    id: exhibit.id,
    truth: 'vrai',
    title: exhibit.title,
    year: exhibit.year,
    claim: exhibit.summary,
    explanation: exhibit.impact,
    exhibitId: exhibit.id,
    sources: exhibit.sources,
  };
}

export function cardFromBluff(bluff: BluffCard): BluffRoundCard {
  return {
    id: bluff.id,
    truth: 'bluff',
    title: bluff.title,
    year: bluff.year,
    claim: bluff.claim,
    explanation: bluff.debunk,
    exhibitId: bluff.relatedExhibitId,
    sources: [],
  };
}

/* ---------- Elo : difficulté adaptative ---------- */

export const ELO = { initial: 1000, k: 32, spread: 200 } as const;

/** Probabilité attendue que le joueur réponde juste face à une carte de cote `item`. */
export function expectedScore(player: number, item: number): number {
  return 1 / (1 + 10 ** ((item - player) / 400));
}

/** Met à jour les deux cotes : la carte « gagne » quand le joueur se trompe. */
export function updateElo(player: number, item: number, correct: boolean): { player: number; item: number } {
  const delta = ELO.k * ((correct ? 1 : 0) - expectedScore(player, item));
  return { player: player + delta, item: item - delta };
}

export type BluffDifficulty = 'facile' | 'moyen' | 'difficile';

/** Difficulté demandée à `/api/ai/bluff` pour un bluff généré en direct, selon la cote du joueur. */
export function difficultyFor(playerRating: number): BluffDifficulty {
  if (playerRating < ELO.initial - 50) {
    return 'facile';
  }
  return playerRating > ELO.initial + 100 ? 'difficile' : 'moyen';
}

/* ---------- Tirage ---------- */

export interface DrawInput {
  exhibits: readonly Exhibit[];
  bluffs: readonly BluffCard[];
  playerRating: number;
  itemRatings: Readonly<Record<string, number>>;
  /** Cartes déjà jouées : évitées tant qu'il en reste d'autres. */
  seen: readonly string[];
}

function unseenOrAll(cards: BluffRoundCard[], seen: ReadonlySet<string>): BluffRoundCard[] {
  const fresh = cards.filter((c) => !seen.has(c.id));
  return fresh.length > 0 ? fresh : cards;
}

/** Tire une carte : vrai ou bluff à pile ou face, puis la carte dont la cote est la plus proche du joueur. */
export function drawBluffCard(input: DrawInput, rng: Rng): BluffRoundCard | undefined {
  const seen = new Set(input.seen);
  const reals = unseenOrAll(
    input.exhibits.filter((e) => e.era === 'archive').map(cardFromExhibit),
    seen,
  );
  const fakes = unseenOrAll(input.bluffs.map(cardFromBluff), seen);
  const pools = [reals, fakes].filter((pool) => pool.length > 0);
  if (pools.length === 0) {
    return undefined;
  }
  const pool = rng.pick(pools);
  const weights = pool.map((card) => {
    const gap = Math.abs((input.itemRatings[card.id] ?? ELO.initial) - input.playerRating);
    return Math.exp(-gap / ELO.spread);
  });
  return pool[pickWeightedIndex(weights, rng)];
}

/* ---------- Mise et règle de score propre ---------- */

export const STAKES = [1, 2, 3, 4, 5] as const;
export type Stake = (typeof STAKES)[number];

/** Confiance annoncée pour chaque mise (probabilité que sa réponse soit juste). */
export const CONFIDENCE_BY_STAKE: Readonly<Record<Stake, number>> = { 1: 0.55, 2: 0.65, 3: 0.75, 4: 0.85, 5: 0.95 };

/** Score de Brier binaire : (confiance − issue)², 0 = parfait, 1 = certitude fausse. */
export function brierScore(confidence: number, correct: boolean): number {
  return (confidence - (correct ? 1 : 0)) ** 2;
}

/**
 * Gains en jetons, proches de 20 × (0,25 − Brier) mais **entiers et exactement propres** :
 * arrondir naïvement le Brier casse la propriété (à 55 % de confiance, miser 2 rapporterait plus que miser 1).
 * Le gain espéré q·(gain + perte) − perte est une droite en q ; d'une mise à la suivante, les droites se
 * croisent en q = 0,6 · 0,667 · 0,8 · 0,875, chaque point de bascule tombant entre deux confiances
 * annoncées. Annoncer sa vraie confiance est donc toujours le meilleur choix.
 */
export const PAYOUT_TABLE: ReadonlyArray<{ stake: Stake; confidence: number; win: number; lose: number }> = [
  { stake: 1, confidence: CONFIDENCE_BY_STAKE[1], win: 1, lose: -1 },
  { stake: 2, confidence: CONFIDENCE_BY_STAKE[2], win: 3, lose: -4 },
  { stake: 3, confidence: CONFIDENCE_BY_STAKE[3], win: 4, lose: -6 },
  { stake: 4, confidence: CONFIDENCE_BY_STAKE[4], win: 5, lose: -10 },
  { stake: 5, confidence: CONFIDENCE_BY_STAKE[5], win: 6, lose: -17 },
];

export function chipsFor(stake: Stake, correct: boolean): number {
  const row = PAYOUT_TABLE[stake - 1];
  return correct ? row.win : row.lose;
}

/** Mises autorisées : on ne peut pas perdre plus que son solde (jamais de dette). */
export function allowedStakes(balance: number): Stake[] {
  return STAKES.filter((stake) => -chipsFor(stake, false) <= balance);
}

export interface BetOutcome {
  correct: boolean;
  confidence: number;
  brier: number;
  /** Variation de jetons (négative si perdu). */
  chips: number;
}

export function resolveBet(card: Pick<BluffRoundCard, 'truth'>, guess: Verdict, stake: Stake): BetOutcome {
  const correct = card.truth === guess;
  const confidence = CONFIDENCE_BY_STAKE[stake];
  return { correct, confidence, brier: brierScore(confidence, correct), chips: chipsFor(stake, correct) };
}

/* ---------- Bilan de calibration ---------- */

export interface CalibrationBucket {
  stake: Stake;
  confidence: number;
  count: number;
  hitRate: number;
}

export type CalibrationVerdict = 'pas-assez' | 'surconfiant' | 'prudent' | 'calibre';

export interface CalibrationReport {
  rounds: number;
  meanBrier: number;
  buckets: CalibrationBucket[];
  verdict: CalibrationVerdict;
}

export const CALIBRATION = { minRounds: 5, tolerance: 0.1 } as const;

function verdictFor(rounds: number, meanConfidence: number, hitRate: number): CalibrationVerdict {
  if (rounds < CALIBRATION.minRounds) {
    return 'pas-assez';
  }
  if (meanConfidence - hitRate > CALIBRATION.tolerance) {
    return 'surconfiant';
  }
  if (hitRate - meanConfidence > CALIBRATION.tolerance) {
    return 'prudent';
  }
  return 'calibre';
}

/** Compare la confiance annoncée au taux de réussite réel, mise par mise. */
export function calibrationReport(history: ReadonlyArray<{ stake: Stake; correct: boolean }>): CalibrationReport {
  const rounds = history.length;
  const buckets = STAKES.map((stake) => {
    const hits = history.filter((h) => h.stake === stake);
    const count = hits.length;
    const hitRate = count > 0 ? hits.filter((h) => h.correct).length / count : 0;
    return { stake, confidence: CONFIDENCE_BY_STAKE[stake], count, hitRate };
  }).filter((b) => b.count > 0);
  const total = (f: (h: { stake: Stake; correct: boolean }) => number) =>
    rounds > 0 ? history.reduce((sum, h) => sum + f(h), 0) / rounds : 0;
  const meanBrier = total((h) => brierScore(CONFIDENCE_BY_STAKE[h.stake], h.correct));
  const meanConfidence = total((h) => CONFIDENCE_BY_STAKE[h.stake]);
  const hitRate = total((h) => (h.correct ? 1 : 0));
  return { rounds, meanBrier, buckets, verdict: verdictFor(rounds, meanConfidence, hitRate) };
}
