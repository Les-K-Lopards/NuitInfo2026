/**
 * Registre des jetons du Casino du Temps.
 *
 * Principes (documentés pour le jury) :
 * - les jetons se gagnent **en apprenant** (œuvre lue, quiz réussi, visite terminée) ;
 * - ils ne s'achètent **jamais** : aucun type d'événement « achat », aucune conversion en argent ;
 * - le solde n'est **jamais négatif** et reste sous des plafonds publics (`CHIP_LIMITS`) ;
 * - une même action d'apprentissage ne rapporte qu'une fois (pas de « farm »), dans un plafond quotidien.
 */

import type { ChipEvent } from './types';

export type ChipEventType = ChipEvent['type'];

export const CHIP_LIMITS = {
  /** Solde de départ offert à chaque visiteur. */
  startingBalance: 20,
  /** Solde maximal : au-delà, les gains sont perdus (la banque ne thésaurise pas). */
  maxBalance: 9_999,
  /** Montant maximal d'un seul événement. */
  maxEventAmount: 100,
  /** Gains d'apprentissage maximum par jour (heure locale du navigateur ignorée : jour UTC). */
  dailyEarnCap: 200,
  /** Nombre d'événements conservés dans l'historique. */
  historySize: 50,
} as const;

/** Barème public des gains d'apprentissage. */
export const LEARNING_REWARDS = {
  'exhibit-read': 2,
  'quiz-passed': 5,
  'tour-completed': 15,
  'bluff-spotted': 3,
} as const;

export type LearningKind = keyof typeof LEARNING_REWARDS;

export interface LearningAction {
  kind: LearningKind;
  /** Identifiant de l'œuvre, de la visite ou de la carte concernée. */
  targetId: string;
}

const CREDIT_TYPES: ReadonlySet<string> = new Set<ChipEventType>(['earn', 'payout', 'bonus']);
const EVENT_TYPES: ReadonlySet<string> = new Set<ChipEventType>(['earn', 'payout', 'bonus', 'bet']);

function clampAmount(amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) {
    return 0;
  }
  return Math.min(Math.floor(amount), CHIP_LIMITS.maxEventAmount);
}

function clampBalance(balance: number): number {
  if (!Number.isFinite(balance) || balance <= 0) {
    return 0;
  }
  return Math.min(Math.floor(balance), CHIP_LIMITS.maxBalance);
}

/**
 * Applique un événement au solde. Montants non finis ou ≤ 0 ignorés, montant tronqué à
 * `maxEventAmount`, résultat borné à [0, maxBalance].
 */
export function applyChipEvent(balance: number, e: ChipEvent): number {
  const start = clampBalance(balance);
  const amount = clampAmount(e.amount);
  const delta = CREDIT_TYPES.has(e.type) ? amount : -amount;
  return clampBalance(start + delta);
}

export interface ChipLedger {
  balance: number;
  events: ChipEvent[];
  /** Clés `kind:targetId` des actions d'apprentissage déjà récompensées. */
  claimed: string[];
  /** Jour UTC (AAAA-MM-JJ) et gains d'apprentissage cumulés ce jour-là. */
  day: string;
  earnedToday: number;
}

export function createLedger(): ChipLedger {
  return { balance: CHIP_LIMITS.startingBalance, events: [], claimed: [], day: '', earnedToday: 0 };
}

/** Enregistre un événement dans le registre (solde + historique borné). */
export function recordChipEvent(ledger: ChipLedger, e: ChipEvent): ChipLedger {
  const balance = applyChipEvent(ledger.balance, e);
  const events = [...ledger.events, e].slice(-CHIP_LIMITS.historySize);
  return { ...ledger, balance, events };
}

export function utcDay(at: number): string {
  return new Date(at).toISOString().slice(0, 10);
}

export interface LearningRewardResult {
  ledger: ChipLedger;
  granted: number;
  /** Pourquoi rien n'a été accordé, le cas échéant. */
  refusal?: 'already-claimed' | 'daily-cap';
}

/** Récompense une action d'apprentissage, une seule fois par cible, dans le plafond quotidien. */
export function claimLearningReward(ledger: ChipLedger, action: LearningAction, at: number): LearningRewardResult {
  const key = `${action.kind}:${action.targetId}`;
  if (ledger.claimed.includes(key)) {
    return { ledger, granted: 0, refusal: 'already-claimed' };
  }
  const day = utcDay(at);
  const earnedToday = ledger.day === day ? ledger.earnedToday : 0;
  const granted = Math.min(LEARNING_REWARDS[action.kind], CHIP_LIMITS.dailyEarnCap - earnedToday);
  if (granted <= 0) {
    return { ledger, granted: 0, refusal: 'daily-cap' };
  }
  const next = recordChipEvent(ledger, { type: 'earn', amount: granted, reason: key, at });
  return {
    ledger: { ...next, claimed: [...ledger.claimed, key], day, earnedToday: earnedToday + granted },
    granted,
  };
}

function isChipEvent(value: unknown): value is ChipEvent {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const e = value as Record<string, unknown>;
  return (
    typeof e.type === 'string' &&
    EVENT_TYPES.has(e.type) &&
    typeof e.amount === 'number' &&
    typeof e.reason === 'string' &&
    typeof e.at === 'number'
  );
}

/**
 * Relit un registre persisté (localStorage) sans lui faire confiance : tout champ invalide
 * est remplacé par sa valeur par défaut, le solde est re-borné.
 */
export function restoreLedger(raw: unknown): ChipLedger {
  const fallback = createLedger();
  if (typeof raw !== 'object' || raw === null) {
    return fallback;
  }
  const r = raw as Record<string, unknown>;
  const events = Array.isArray(r.events) ? r.events.filter(isChipEvent).slice(-CHIP_LIMITS.historySize) : [];
  const claimed = Array.isArray(r.claimed) ? r.claimed.filter((c): c is string => typeof c === 'string') : [];
  return {
    balance: typeof r.balance === 'number' ? clampBalance(r.balance) : fallback.balance,
    events,
    claimed,
    day: typeof r.day === 'string' ? r.day : '',
    earnedToday: typeof r.earnedToday === 'number' ? clampBalance(r.earnedToday) : 0,
  };
}
