import type { Exhibit } from '@mnemosyne/core/museum';
import { z } from 'zod';

/** Exhibit facts sent to the model (trusted museum content only, never visitor text). */
export const exhibitFactSchema = z.object({
  id: z.string(),
  title: z.string(),
  year: z.number(),
  era: z.enum(['archive', 'future']),
  summary: z.string(),
  easyRead: z.string(),
  impact: z.string(),
  story: z.string().optional(),
  sources: z.array(z.string()).optional(),
});

export type ExhibitFact = z.infer<typeof exhibitFactSchema>;

export type ExhibitLookup = (id: string) => Exhibit | undefined;

/** Facts of an exhibit; `detailed` adds the long label and the source names. */
export function toFact(exhibit: Exhibit, detailed = false): ExhibitFact {
  const fact: ExhibitFact = {
    id: exhibit.id,
    title: exhibit.title,
    year: exhibit.year,
    era: exhibit.era,
    summary: exhibit.summary,
    easyRead: exhibit.easyRead,
    impact: exhibit.impact,
  };
  return detailed ? { ...fact, story: exhibit.story, sources: exhibit.sources.map((source) => source.label) } : fact;
}

/** Known exhibits for the given ids, in order, without duplicates. */
export function resolveExhibits(ids: readonly string[], lookup: ExhibitLookup): Exhibit[] {
  const found: Exhibit[] = [];
  for (const id of new Set(ids)) {
    const exhibit = lookup(id);
    if (exhibit) {
      found.push(exhibit);
    }
  }
  return found;
}

/** Marker shown next to the year of an imagined (future era) memory. */
export function futureMark(era: ExhibitFact['era']): string {
  return era === 'future' ? ' (souvenir du futur imaginé)' : '';
}
