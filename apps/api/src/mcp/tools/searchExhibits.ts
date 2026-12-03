import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod';

import type { McpDeps } from '../deps';
import { bilingual, toolResult } from './results';
import {
  FICTION_NOTICE,
  eraSchema,
  exhibitSummarySchema,
  formatExhibitLine,
  roomIdSchema,
  summarizeExhibit,
  yearSchema,
} from './schemas';

const DEFAULT_LIMIT = 8;

const inputSchema = z.object({
  query: z
    .string()
    .trim()
    .max(120)
    .optional()
    .describe('Mots à chercher dans le titre, le résumé, les personnes et les tags (ex. « CRISPR », « fusion »). / Free text.'),
  room: roomIdSchema.optional().describe('Restreindre à une salle du musée. / Restrict to one museum room.'),
  era: eraSchema
    .optional()
    .describe('« archive » = faits réels sourcés 2006–2026 ; « future » = fiction 2027–2046. / archive = real facts, future = fiction.'),
  year_from: yearSchema.optional().describe('Année minimale incluse (2006–2046). / Earliest year, inclusive.'),
  year_to: yearSchema.optional().describe('Année maximale incluse (2006–2046). / Latest year, inclusive.'),
  limit: z.number().int().min(1).max(20).optional().describe('Nombre maximal de résultats (1–20, 8 par défaut). / Max results.'),
});

const outputSchema = z.object({
  total: z.number(),
  results: z.array(exhibitSummarySchema),
});

export function registerSearchExhibits(server: McpServer, deps: McpDeps): void {
  server.registerTool(
    'search_exhibits',
    {
      title: 'Chercher des œuvres du musée',
      description: bilingual(
        'Cherche des œuvres dans Mnémosyne, le Musée des souvenirs du futur (2006→2046), par texte, salle, ère ou période. ' +
          'À utiliser pour trouver des œuvres à montrer ou à citer avant get_exhibit ou plan_guided_tour. ' +
          'Renvoie pour chaque œuvre : id, titre, année, ère, salle, résumé et lien profond vers sa page sur le site.',
        'Search the Mnemosyne museum (2006→2046) by text, room, era or years. Use it to find exhibits before get_exhibit or ' +
          'plan_guided_tour. Returns id, title, year, era, room, summary and a deep link to each exhibit page.',
      ),
      inputSchema,
      outputSchema,
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async ({ query, room, era, year_from: yearFrom, year_to: yearTo, limit }) => {
      const matches = deps.museum.searchExhibits({ text: query || undefined, roomId: room, era, yearFrom, yearTo });
      const results = matches
        .slice(0, limit ?? DEFAULT_LIMIT)
        .map((exhibit) => summarizeExhibit(exhibit, deps.museum.rooms, deps.links));
      deps.log('tool', { tool: 'search_exhibits', total: matches.length });
      const header =
        results.length === 0
          ? 'Aucune œuvre ne correspond. Essaie des mots plus simples ou retire un filtre. / No match: broaden the search.'
          : `${matches.length} œuvre(s) trouvée(s), ${results.length} affichée(s) :`;
      const hasFiction = results.some((item) => item.era === 'future');
      const lines = [header, ...results.map(formatExhibitLine), ...(hasFiction ? [FICTION_NOTICE] : [])];
      return toolResult(lines.join('\n'), { total: matches.length, results });
    },
  );
}
