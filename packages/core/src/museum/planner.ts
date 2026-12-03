/**
 * Planificateur de visites sur mesure, partagé par la Roue du Destin (web) et le serveur MCP.
 *
 * 1. Chaque œuvre reçoit un score : intérêts du profil + intérêts demandés + nouveauté.
 * 2. Tirage sans remise pondéré par softmax (astuce de Gumbel) : la visite colle aux goûts
 *    sans être toujours la même.
 * 3. Si possible, la visite mêle archives réelles et futurs imaginés.
 * 4. Ordre de parcours : chronologique, de 2006 vers 2046.
 */
import type { Exhibit, Tour, VisitorProfile } from './types';
import type { Rng } from '../shared/rng';

/* ---------- Profil d'intérêts (aussi utilisé par le recommandeur de la Roue) ---------- */

export function normalizeTag(tag: string): string {
  return tag.trim().toLowerCase();
}

/** Intérêts normalisés dans [0, 1] (poids négatifs ou non finis ramenés à 0). */
export function normalizeInterests(interests: Record<string, number>): Map<string, number> {
  const entries = Object.entries(interests).map(([tag, w]): [string, number] => [
    normalizeTag(tag),
    Number.isFinite(w) ? Math.max(0, w) : 0,
  ]);
  const max = Math.max(0, ...entries.map(([, w]) => w));
  return new Map(entries.map(([tag, w]) => [tag, max > 0 ? w / max : 0]));
}

/** Somme des intérêts portés par les tags d'une œuvre (et par sa salle, utilisée comme tag). */
export function exhibitAffinity(exhibit: Pick<Exhibit, 'tags' | 'roomId'>, interests: Map<string, number>): number {
  const tags = new Set([...exhibit.tags.map(normalizeTag), exhibit.roomId]);
  let total = 0;
  for (const tag of tags) {
    total += interests.get(tag) ?? 0;
  }
  return total;
}

/* ---------- Planificateur ---------- */

export interface PlanTourInput {
  profile: VisitorProfile;
  /** Durée souhaitée, bornée à [PLANNER.minMinutes, PLANNER.maxMinutes]. */
  minutes: number;
  /** Mots-clés demandés explicitement (tags, salles ou mots libres). */
  interests?: string[];
  /** Catalogue des œuvres (le cœur ne lit pas le contenu lui-même). */
  exhibits: readonly Exhibit[];
}

export const PLANNER = {
  minMinutes: 5,
  maxMinutes: 180,
  maxStops: 12,
  minutesPerStop: { tous: 4, enfants: 3, experts: 6 },
  /** Bonus d'une œuvre correspondant à un intérêt demandé explicitement. */
  requestedBonus: 2,
  /** Bonus d'une œuvre pas encore vue. */
  noveltyBonus: 0.5,
  /** Température du tirage : plus elle est haute, plus la visite est variée. */
  temperature: 0.6,
} as const;

function matchesRequest(exhibit: Exhibit, words: readonly string[]): boolean {
  const haystack = [...exhibit.tags, exhibit.roomId, exhibit.title].map(normalizeTag);
  return words.some((word) => haystack.some((h) => h.includes(word)));
}

/** Fonction de score des œuvres pour un profil et une demande donnés. */
export function exhibitScorer(profile: VisitorProfile, words: readonly string[]): (exhibit: Exhibit) => number {
  const interests = normalizeInterests(profile.interests);
  const visited = new Set(profile.visited);
  return (exhibit) => {
    const requested = matchesRequest(exhibit, words) ? PLANNER.requestedBonus : 0;
    const novelty = visited.has(exhibit.id) ? 0 : PLANNER.noveltyBonus;
    return exhibitAffinity(exhibit, interests) + requested + novelty;
  };
}

/** Bruit de Gumbel : argmax(score/T + G) suit exactement la loi softmax(score/T). */
function gumbel(rng: Rng): number {
  const u = Math.max(rng.next(), Number.EPSILON);
  return -Math.log(-Math.log(u));
}

/** Remplace la dernière étape par la meilleure œuvre de l'ère manquante, pour mêler passé et futur. */
function balanceEras(chosen: Exhibit[], ranked: readonly Exhibit[]): Exhibit[] {
  if (chosen.length < 3 || new Set(chosen.map((e) => e.era)).size > 1) {
    return chosen;
  }
  const other = ranked.find((e) => e.era !== chosen[0].era);
  return other ? [...chosen.slice(0, -1), other] : chosen;
}

function stopCount(minutes: number, perStop: number, available: number): number {
  const bounded = Math.min(Math.max(minutes, PLANNER.minMinutes), PLANNER.maxMinutes);
  return Math.min(Math.max(1, Math.floor(bounded / perStop)), PLANNER.maxStops, available);
}

function describe(chosen: readonly Exhibit[], words: readonly string[]): { title: string; description: string } {
  const theme = words.length > 0 ? words.join(', ') : 'vos curiosités';
  const first = chosen[0]?.year;
  const last = chosen.at(-1)?.year;
  return {
    title: `Visite sur mesure : ${theme}`,
    description:
      chosen.length > 0
        ? `${chosen.length} œuvres choisies pour vous, de ${first} à ${last}, à parcourir dans l'ordre du temps.`
        : 'Aucune œuvre disponible pour cette visite.',
  };
}

export function planTour(input: PlanTourInput, rng: Rng): Tour {
  const words = (input.interests ?? []).map(normalizeTag).filter((w) => w.length > 0);
  const perStop = PLANNER.minutesPerStop[input.profile.audience];
  const score = exhibitScorer(input.profile, words);
  const ranked = input.exhibits
    .map((exhibit) => ({ exhibit, key: score(exhibit) / PLANNER.temperature + gumbel(rng) }))
    .sort((a, b) => b.key - a.key)
    .map((entry) => entry.exhibit);
  const count = stopCount(input.minutes, perStop, ranked.length);
  const chosen = balanceEras(ranked.slice(0, count), ranked.slice(count)).sort(
    (a, b) => a.year - b.year || a.id.localeCompare(b.id),
  );
  const exhibitIds = chosen.map((e) => e.id);
  return {
    id: `sur-mesure-${rng.int(0, 0xffffff).toString(36)}`,
    ...describe(chosen, words),
    exhibitIds,
    durationMinutes: exhibitIds.length * perStop,
    audience: input.profile.audience,
  };
}

/** Lien profond vers la visite (CONTRACTS §6). */
export function tourLink(tour: Pick<Tour, 'exhibitIds' | 'title'>): string {
  const params = new URLSearchParams({ ids: tour.exhibitIds.join(','), titre: tour.title });
  return `/visite?${params.toString()}`;
}
