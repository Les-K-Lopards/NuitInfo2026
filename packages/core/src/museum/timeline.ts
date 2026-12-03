import type { Era, Exhibit } from './types';

export interface TimelineEntry {
  year: number;
  era: Era;
  exhibitIds: string[];
}

/** Dernière année de l'ère « archive » : au-delà, ce sont des souvenirs du futur. */
export const LAST_ARCHIVE_YEAR = 2026;

/** Ère attendue pour une année, utile pour les années sans œuvre ou les contrôles de contenu. */
export function eraOfYear(year: number): Era {
  return year <= LAST_ARCHIVE_YEAR ? 'archive' : 'future';
}

/**
 * Regroupe les œuvres par année (ordre croissant). Dans une année, les œuvres sont triées par titre.
 * L'ère d'une année est « future » dès qu'une de ses œuvres est un souvenir du futur :
 * la fiction ne doit jamais passer pour un fait réel.
 */
export function buildTimeline(exhibits: readonly Exhibit[]): TimelineEntry[] {
  const byYear = new Map<number, Exhibit[]>();
  for (const exhibit of exhibits) {
    const bucket = byYear.get(exhibit.year) ?? [];
    bucket.push(exhibit);
    byYear.set(exhibit.year, bucket);
  }
  return [...byYear.entries()]
    .sort(([a], [b]) => a - b)
    .map(([year, items]) => ({
      year,
      era: items.some((item) => item.era === 'future') ? 'future' : 'archive',
      exhibitIds: [...items]
        .sort((a, b) => a.title.localeCompare(b.title, 'fr') || a.id.localeCompare(b.id))
        .map((item) => item.id),
    }));
}
