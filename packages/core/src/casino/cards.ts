/**
 * Cartes Chrono : chaque œuvre du musée est une carte à collectionner.
 *
 * - Un booster coûte des jetons (gagnés en apprenant) et contient 3 cartes.
 * - Les **taux d'apparition sont publics et exacts** : `boosterRates` renvoie les taux réellement
 *   appliqués au catalogue (une rareté absente du catalogue est retirée, les autres renormalisées).
 * - Un doublon est recyclé en jetons ; compléter une salle déclenche son **jackpot** (bonus + œuvre secrète).
 */
import type { Exhibit, RoomId } from '../museum/types';
import type { Rng } from '../shared/rng';
import { pickWeightedIndex } from './wheel';

export type Rarity = 'commune' | 'rare' | 'epique' | 'legendaire';

export const RARITIES: readonly Rarity[] = ['commune', 'rare', 'epique', 'legendaire'];

export const RARITY_LABELS: Readonly<Record<Rarity, string>> = {
  commune: 'Commune',
  rare: 'Rare',
  epique: 'Épique',
  legendaire: 'Légendaire',
};

/** Taux nominaux par carte tirée. */
export const BASE_RATES: Readonly<Record<Rarity, number>> = { commune: 0.6, rare: 0.25, epique: 0.12, legendaire: 0.03 };

export const CARDS = {
  boosterCost: 5,
  boosterSize: 3,
  duplicateRefund: 1,
  jackpotBonus: 50,
} as const;

export interface ChronoCard {
  id: string;
  exhibitId: string;
  roomId: RoomId;
  title: string;
  year: number;
  rarity: Rarity;
}

/** Rareté d'une œuvre, règle publique : hasard heureux > futur imaginé > œuvre à quiz > le reste. */
export function rarityOf(exhibit: Pick<Exhibit, 'happyAccident' | 'era' | 'quiz'>): Rarity {
  if (exhibit.happyAccident) {
    return 'legendaire';
  }
  if (exhibit.era === 'future') {
    return 'epique';
  }
  return exhibit.quiz ? 'rare' : 'commune';
}

export function buildDeck(exhibits: readonly Exhibit[]): ChronoCard[] {
  return exhibits.map((e) => ({
    id: `carte-${e.id}`,
    exhibitId: e.id,
    roomId: e.roomId,
    title: e.title,
    year: e.year,
    rarity: rarityOf(e),
  }));
}

/** Taux réellement appliqués à ce paquet (Σ = 1), ceux qu'on affiche au joueur. */
export function boosterRates(deck: readonly ChronoCard[]): Record<Rarity, number> {
  const present = RARITIES.filter((r) => deck.some((c) => c.rarity === r));
  const total = present.reduce((sum, r) => sum + BASE_RATES[r], 0);
  return Object.fromEntries(
    RARITIES.map((r) => [r, present.includes(r) && total > 0 ? BASE_RATES[r] / total : 0]),
  ) as Record<Rarity, number>;
}

/** Probabilité d'obtenir au moins une carte de cette rareté dans un booster. */
export function chanceAtLeastOne(rate: number, size: number = CARDS.boosterSize): number {
  return 1 - (1 - rate) ** size;
}

export function openBooster(deck: readonly ChronoCard[], rng: Rng): ChronoCard[] {
  if (deck.length === 0) {
    return [];
  }
  const rates = boosterRates(deck);
  // Seules les raretés présentes sont tirables : même un arrondi flottant ne peut viser une rareté vide.
  const present = RARITIES.filter((r) => rates[r] > 0);
  return Array.from({ length: CARDS.boosterSize }, () => {
    const rarity = present[pickWeightedIndex(present.map((r) => rates[r]), rng)];
    return rng.pick(deck.filter((c) => c.rarity === rarity));
  });
}

export type Collection = Record<string, number>;

export interface BoosterResult {
  collection: Collection;
  newCards: ChronoCard[];
  duplicates: ChronoCard[];
  /** Jetons rendus pour les doublons. */
  refund: number;
  /** Salles complétées par ce booster (jackpot). */
  jackpots: RoomId[];
}

/** Salles dont toutes les cartes sont dans la collection. */
export function completedRooms(deck: readonly ChronoCard[], collection: Readonly<Collection>): RoomId[] {
  const rooms = [...new Set(deck.map((c) => c.roomId))];
  return rooms.filter((room) => deck.filter((c) => c.roomId === room).every((c) => (collection[c.id] ?? 0) > 0));
}

export function addToCollection(
  deck: readonly ChronoCard[],
  collection: Readonly<Collection>,
  cards: readonly ChronoCard[],
): BoosterResult {
  const before = new Set(completedRooms(deck, collection));
  const next: Collection = { ...collection };
  const newCards: ChronoCard[] = [];
  const duplicates: ChronoCard[] = [];
  for (const card of cards) {
    const owned = next[card.id] ?? 0;
    if (owned > 0) {
      duplicates.push(card);
    } else {
      newCards.push(card);
    }
    next[card.id] = owned + 1;
  }
  return {
    collection: next,
    newCards,
    duplicates,
    refund: duplicates.length * CARDS.duplicateRefund,
    jackpots: completedRooms(deck, next).filter((room) => !before.has(room)),
  };
}
