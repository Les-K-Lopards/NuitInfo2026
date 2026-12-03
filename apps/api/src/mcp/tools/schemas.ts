import * as z from 'zod';

import type { Exhibit, Room } from '@mnemosyne/core/museum';

import type { SiteLinks } from '../links';

export const ROOM_IDS = [
  'sante-vivant',
  'climat-energie',
  'espace',
  'numerique-ia',
  'societe-inclusion',
  'cabinet-curiosites',
] as const;

export const roomIdSchema = z.enum(ROOM_IDS);
export const eraSchema = z.enum(['archive', 'future']);
export const yearSchema = z.number().int().min(2006).max(2046);
export const exhibitIdSchema = z
  .string()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9-]+$/, 'Identifiant attendu : minuscules, chiffres et tirets.');

export const exhibitSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  year: z.number(),
  era: eraSchema,
  roomId: z.string(),
  roomTitle: z.string(),
  summary: z.string(),
  url: z.string(),
});

export type ExhibitSummary = z.infer<typeof exhibitSummarySchema>;

export const FICTION_NOTICE =
  'Ère « futur » (2027–2046) : fiction optimiste assumée, pas un fait. / Future era: clearly labelled optimistic fiction, not a fact.';

export function summarizeExhibit(exhibit: Exhibit, rooms: readonly Room[], links: SiteLinks): ExhibitSummary {
  return {
    id: exhibit.id,
    title: exhibit.title,
    year: exhibit.year,
    era: exhibit.era,
    roomId: exhibit.roomId,
    roomTitle: rooms.find((room) => room.id === exhibit.roomId)?.title ?? exhibit.roomId,
    summary: exhibit.summary,
    url: links.exhibit(exhibit.id),
  };
}

export function formatExhibitLine(item: ExhibitSummary): string {
  const label = item.era === 'future' ? ' (fiction)' : '';
  return `- ${item.year} · ${item.title}${label} — ${item.roomTitle}\n  ${item.summary}\n  ${item.url}`;
}
