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
