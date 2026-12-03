/**
 * Recommandeur de la Roue du Destin : un bandit à exploration softmax (Boltzmann).
 *
 * Pour chaque salle r :
 *   affinité  a_r = moyenne, sur les œuvres de la salle, de la somme des poids d'intérêt de leurs tags (normalisés dans [0, 1])
 *   nouveauté n_r = part des œuvres de la salle pas encore vues
 *   score     s_r = a_r + EXPLORATION × n_r
 *   p_r = (1 − ε) × softmax(s / T)_r + ε / N      (ε garantit à chaque salle une part visible de la roue)
 *
 * Les intérêts apprennent des lectures (`reinforceInterests`) : la roue s'adapte au visiteur,
 * tout en gardant une part de hasard pour lui faire découvrir d'autres salles.
 */
import type { Exhibit, RoomId, VisitorProfile } from '../museum/types';
import { exhibitAffinity, normalizeInterests, normalizeTag } from '../museum/planner';
import type { WheelSegment } from './types';

export const WHEEL_ROOMS: readonly RoomId[] = [
  'sante-vivant',
  'climat-energie',
  'espace',
  'numerique-ia',
  'societe-inclusion',
  'cabinet-curiosites',
];

export const WHEEL_PARAMS = {
  /** Température du softmax : plus elle est haute, plus la roue est équilibrée. */
  temperature: 0.35,
  /** Poids de la nouveauté (salles peu explorées). */
  exploration: 0.5,
  /** Part de la roue répartie uniformément entre toutes les salles. */
  epsilon: 0.12,
  /** Taux d'apprentissage des intérêts et facteur d'oubli. */
  learningRate: 0.3,
  decay: 0.95,
} as const;

export interface RoomScore {
  roomId: RoomId;
  affinity: number;
  novelty: number;
  score: number;
  probability: number;
  topTags: string[];
}

function topTagsOf(exhibits: readonly Exhibit[], interests: Map<string, number>): string[] {
  const weights = new Map<string, number>();
  for (const tag of exhibits.flatMap((e) => e.tags.map(normalizeTag))) {
    const w = interests.get(tag) ?? 0;
    if (w > 0) {
      weights.set(tag, w);
    }
  }
  return [...weights.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([tag]) => tag);
}

function roomRaw(roomId: RoomId, profile: VisitorProfile, exhibits: readonly Exhibit[], interests: Map<string, number>) {
  const inRoom = exhibits.filter((e) => e.roomId === roomId);
  if (inRoom.length === 0) {
    return { roomId, affinity: interests.get(roomId) ?? 0, novelty: 1, topTags: [] };
  }
  const visited = new Set(profile.visited);
  const affinity = inRoom.reduce((sum, e) => sum + exhibitAffinity(e, interests), 0) / inRoom.length;
  const novelty = inRoom.filter((e) => !visited.has(e.id)).length / inRoom.length;
  return { roomId, affinity, novelty, topTags: topTagsOf(inRoom, interests) };
}

/** Softmax numériquement stable. */
export function softmax(values: readonly number[], temperature: number): number[] {
  const scaled = values.map((v) => v / temperature);
  const max = Math.max(...scaled);
  const exps = scaled.map((v) => Math.exp(v - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((v) => v / sum);
}

/** Scores détaillés de chaque salle : c'est ce qu'affiche le bouton « Pourquoi ? ». */
export function scoreRooms(profile: VisitorProfile, exhibits: readonly Exhibit[] = []): RoomScore[] {
  const interests = normalizeInterests(profile.interests);
  const raws = WHEEL_ROOMS.map((roomId) => roomRaw(roomId, profile, exhibits, interests));
  const scores = raws.map((r) => r.affinity + WHEEL_PARAMS.exploration * r.novelty);
  const soft = softmax(scores, WHEEL_PARAMS.temperature);
  const { epsilon } = WHEEL_PARAMS;
  return raws.map((r, i) => ({
    ...r,
    score: scores[i],
    probability: (1 - epsilon) * soft[i] + epsilon / raws.length,
  }));
}

function reasonFor(room: RoomScore): string {
  if (room.topTags.length > 0) {
    return `Vos intérêts (${room.topTags.join(', ')}) pèsent pour cette salle.`;
  }
  if (room.affinity > 0) {
    return 'Vous avez montré de l’intérêt pour cette salle.';
  }
  if (room.novelty >= 0.5) {
    return 'Salle encore peu explorée : bonus de découverte.';
  }
  return 'Part du hasard : chaque salle garde sa chance.';
}

/** Segments de la Roue du Destin : la taille de chaque case est sa probabilité (Σ = 1). */
export function computeWheel(profile: VisitorProfile, exhibits: readonly Exhibit[] = []): WheelSegment[] {
  return scoreRooms(profile, exhibits).map((room) => ({
    roomId: room.roomId,
    probability: room.probability,
    reason: reasonFor(room),
  }));
}

/** Probabilité en pourcentage arrondi, pour l'affichage (« 23 % »). */
export function formatProbability(probability: number): string {
  return `${Math.round(probability * 100)} %`;
}

/**
 * Apprentissage en ligne des intérêts : oubli progressif de tous les poids, puis renforcement
 * des tags de l'œuvre selon le signal (1 = lue en entier ou quiz réussi, 0 = survolée).
 */
export function reinforceInterests(
  interests: Record<string, number>,
  tags: readonly string[],
  reward: number,
): Record<string, number> {
  const { learningRate, decay } = WHEEL_PARAMS;
  const signal = Math.min(1, Math.max(0, reward));
  const next: Record<string, number> = {};
  for (const [tag, weight] of Object.entries(interests)) {
    next[tag] = weight * decay;
  }
  for (const tag of new Set(tags.map(normalizeTag))) {
    next[tag] = (next[tag] ?? 0) + learningRate * signal;
  }
  return next;
}
