/**
 * Données persistées du Casino du Temps et leur relecture méfiante : localStorage est modifiable
 * par l'utilisateur, donc chaque champ est revalidé et borné à la relecture.
 */
import { ELO, restoreLedger, STAKES, type ChipLedger, type Collection, type Stake } from '@mnemosyne/core/casino';

export interface BluffRecord {
  stake: Stake;
  correct: boolean;
}

export interface BluffProgress {
  rating: number;
  itemRatings: Record<string, number>;
  seen: string[];
  history: BluffRecord[];
}

export interface CasinoData extends ChipLedger {
  vip: boolean;
  tourIds: string[];
  /** Profil d'intérêts appris des lectures (tag → poids). */
  interests: Record<string, number>;
  visited: string[];
  bluff: BluffProgress;
  /** Codes secrets déjà récompensés. */
  eggs: string[];
  /** Cartes Chrono possédées (id de carte → exemplaires) et salles dont le jackpot est tombé. */
  collection: Collection;
  jackpots: string[];
  /** Sons du casino (WebAudio), coupés par défaut. */
  sound: boolean;
  /** Codes secrets au clavier (Konami, 777), désactivables : WCAG 2.1.4. */
  secretCodes: boolean;
  avatar: Avatar;
}

export const AVATARS = ['jeton', 'carte', 'de'] as const;
export type Avatar = (typeof AVATARS)[number];

function isAvatar(value: unknown): value is Avatar {
  return (AVATARS as readonly unknown[]).includes(value);
}

/** Bornes de stockage : l'état reste petit même après des heures de jeu. */
export const STORAGE_LIMITS = { history: 100, seen: 300, ratings: 300, list: 500, copies: 99 } as const;

export function initialCasinoData(): CasinoData {
  return {
    ...restoreLedger(undefined),
    vip: false,
    tourIds: [],
    interests: {},
    visited: [],
    bluff: { rating: ELO.initial, itemRatings: {}, seen: [], history: [] },
    eggs: [],
    collection: {},
    jackpots: [],
    sound: false,
    secretCodes: true,
    avatar: 'jeton',
  };
}

const DATA_KEYS = Object.keys(initialCasinoData()) as (keyof CasinoData)[];

/** Ne garde que les données (sans les actions) pour la persistance. */
export function pickCasinoData(state: CasinoData): CasinoData {
  return Object.fromEntries(DATA_KEYS.map((key) => [key, state[key]])) as unknown as CasinoData;
}

function stringList(value: unknown, limit: number = STORAGE_LIMITS.list): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string').slice(-limit) : [];
}

function numberRecord(value: unknown, limit: number = STORAGE_LIMITS.list): Record<string, number> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return {};
  }
  const entries = Object.entries(value).filter(
    (entry): entry is [string, number] => typeof entry[1] === 'number' && Number.isFinite(entry[1]),
  );
  return Object.fromEntries(entries.slice(-limit));
}

/** Collection relue : entiers de 1 à 99 exemplaires, rien d'autre. */
function collectionRecord(value: unknown): Collection {
  const counts = numberRecord(value);
  return Object.fromEntries(
    Object.entries(counts).filter(([, n]) => Number.isInteger(n) && n >= 1 && n <= STORAGE_LIMITS.copies),
  );
}

function isBluffRecord(value: unknown): value is BluffRecord {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { stake, correct } = value as Record<string, unknown>;
  return (STAKES as readonly unknown[]).includes(stake) && typeof correct === 'boolean';
}

function restoreBluff(raw: unknown): BluffProgress {
  const r = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const history = Array.isArray(r.history) ? r.history.filter(isBluffRecord) : [];
  return {
    rating: typeof r.rating === 'number' && Number.isFinite(r.rating) ? r.rating : ELO.initial,
    itemRatings: numberRecord(r.itemRatings, STORAGE_LIMITS.ratings),
    seen: stringList(r.seen, STORAGE_LIMITS.seen),
    history: history.slice(-STORAGE_LIMITS.history),
  };
}

/** Relit l'état persisté sans lui faire confiance. */
export function restoreCasinoData(raw: unknown): CasinoData {
  const r = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  return {
    ...restoreLedger(r),
    vip: r.vip === true,
    tourIds: stringList(r.tourIds),
    interests: numberRecord(r.interests),
    visited: stringList(r.visited),
    bluff: restoreBluff(r.bluff),
    eggs: stringList(r.eggs),
    collection: collectionRecord(r.collection),
    jackpots: stringList(r.jackpots),
    sound: r.sound === true,
    secretCodes: r.secretCodes !== false,
    avatar: isAvatar(r.avatar) ? r.avatar : 'jeton',
  };
}

export function ledgerOf(state: CasinoData): ChipLedger {
  const { balance, events, claimed, day, earnedToday } = state;
  return { balance, events, claimed, day, earnedToday };
}

/** Manche de Vrai ou Bluff enregistrée : cotes Elo (sauf cartes éphémères de l'IA), cartes vues bornées. */
export function nextBluffProgress(
  bluff: BluffProgress,
  round: { cardId: string; stake: Stake; correct: boolean; elo: { player: number; item: number } },
): BluffProgress {
  const ephemeral = round.cardId.startsWith('ia-');
  return {
    rating: round.elo.player,
    itemRatings: ephemeral ? bluff.itemRatings : { ...bluff.itemRatings, [round.cardId]: round.elo.item },
    seen:
      ephemeral || bluff.seen.includes(round.cardId)
        ? bluff.seen
        : [...bluff.seen, round.cardId].slice(-STORAGE_LIMITS.seen),
    history: [...bluff.history, { stake: round.stake, correct: round.correct }].slice(-STORAGE_LIMITS.history),
  };
}
