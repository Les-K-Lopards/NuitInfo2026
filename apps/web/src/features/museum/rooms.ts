import type { Exhibit, Room } from '@mnemosyne/core/museum';

const ROOM_ICONS: Readonly<Record<string, string>> = {
  coeur: '❤️',
  soleil: '☀️',
  fusee: '🚀',
  puce: '💾',
  mains: '🤝',
  loupe: '🔎',
};

/** Pictogramme décoratif d'une salle (clé `icon` du contenu). */
export function roomIcon(room: Pick<Room, 'icon'>): string {
  return ROOM_ICONS[room.icon] ?? '✦';
}

/** Œuvres d'une salle, par ordre chronologique. */
export function exhibitsOfRoom(exhibits: readonly Exhibit[], roomId: string): Exhibit[] {
  return exhibits.filter((exhibit) => exhibit.roomId === roomId).sort((a, b) => a.year - b.year);
}

/** « 1 œuvre », « 3 œuvres », « aucune œuvre pour l'instant ». */
export function countLabel(count: number, singular = 'œuvre', plural = 'œuvres'): string {
  if (count === 0) {
    return `aucune ${singular} pour l’instant`;
  }
  return `${count} ${count === 1 ? singular : plural}`;
}

/** Résout une liste d'identifiants en œuvres existantes, dans l'ordre donné, sans doublon. */
export function resolveExhibits(
  ids: readonly string[],
  lookup: (id: string) => Exhibit | undefined,
): Exhibit[] {
  const seen = new Set<string>();
  const result: Exhibit[] = [];
  for (const id of ids) {
    const exhibit = seen.has(id) ? undefined : lookup(id);
    seen.add(id);
    if (exhibit !== undefined) {
      result.push(exhibit);
    }
  }
  return result;
}

/** Période couverte : « de 2006 à 2041 », « en 2020 », ou chaîne vide sans œuvre. */
export function yearSpan(items: readonly Pick<Exhibit, 'year'>[]): string {
  if (items.length === 0) {
    return '';
  }
  const years = items.map((item) => item.year);
  const first = Math.min(...years);
  const last = Math.max(...years);
  return first === last ? `en ${first}` : `de ${first} à ${last}`;
}

/** Résumé d'une salle pour la signalétique : « 8 œuvres, de 2006 à 2041 ». */
export function roomSummary(items: readonly Pick<Exhibit, 'year'>[]): string {
  return [countLabel(items.length), yearSpan(items)].filter(Boolean).join(', ');
}

export interface Neighbours<T> {
  /** Rang à partir de 1 (0 si l'élément est absent). */
  position: number;
  previous?: T;
  next?: T;
}

/** Voisins d'un élément dans une liste ordonnée (salle précédente et suivante). */
export function neighboursOf<T extends { id: string }>(
  list: readonly T[],
  id: string,
): Neighbours<T> {
  const index = list.findIndex((item) => item.id === id);
  if (index < 0) {
    return { position: 0 };
  }
  return { position: index + 1, previous: list[index - 1], next: list[index + 1] };
}
