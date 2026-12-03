import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod';

import type { McpDeps } from '../deps';
import { bilingual, toolError, toolResult } from './results';
import { FICTION_NOTICE, exhibitIdSchema, exhibitSummarySchema, summarizeExhibit } from './schemas';

const inputSchema = z.object({
  id: exhibitIdSchema.describe('Identifiant de l’œuvre, tel que renvoyé par search_exhibits. / Exhibit id from search_exhibits.'),
});

const outputSchema = exhibitSummarySchema.extend({
  story: z.string(),
  easyRead: z.string(),
  impact: z.string(),
  people: z.array(z.string()),
  tags: z.array(z.string()),
  happyAccident: z.boolean(),
  sources: z.array(z.object({ label: z.string(), url: z.string() })),
  imageAlt: z.string(),
  isFiction: z.boolean(),
});

export function registerGetExhibit(server: McpServer, deps: McpDeps): void {
  server.registerTool(
    'get_exhibit',
    {
      title: 'Lire le cartel complet d’une œuvre',
      description: bilingual(
        'Donne le cartel complet d’une œuvre du musée à partir de son id : histoire longue, version FALC (facile à lire et à ' +
          'comprendre), impact, personnes, tags, sources (https) et lien vers sa page. À utiliser après search_exhibits, ' +
          'pour raconter une œuvre ou l’expliquer simplement. Les œuvres de l’ère « future » sont de la fiction signalée.',
        'Full label of one exhibit by id: long story, easy-to-read version, impact, people, tags, https sources and page link. ' +
          'Use after search_exhibits to tell or simplify an exhibit. Future-era exhibits are labelled fiction.',
      ),
      inputSchema,
      outputSchema,
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async ({ id }) => {
      const exhibit = deps.museum.getExhibit(id);
      deps.log('tool', { tool: 'get_exhibit', found: exhibit !== undefined });
      if (!exhibit) {
        return toolError(`Aucune œuvre avec l’id « ${id} ». Utilise search_exhibits pour trouver un id valide. / Unknown id.`);
      }
      const isFiction = exhibit.era === 'future';
      const data = {
        ...summarizeExhibit(exhibit, deps.museum.rooms, deps.links),
        story: exhibit.story,
        easyRead: exhibit.easyRead,
        impact: exhibit.impact,
        people: exhibit.people,
        tags: exhibit.tags,
        happyAccident: exhibit.happyAccident === true,
        sources: exhibit.sources,
        imageAlt: exhibit.image.alt,
        isFiction,
      };
      const sources = data.sources.map((source) => `- ${source.label} : ${source.url}`);
      const text = [
        `${data.title} (${data.year}) — ${data.roomTitle}`,
        ...(isFiction ? [FICTION_NOTICE] : []),
        '',
        data.story,
        '',
        `Version FALC : ${data.easyRead}`,
        `Pourquoi ça compte : ${data.impact}`,
        ...(sources.length > 0 ? ['Sources :', ...sources] : []),
        `Page de l’œuvre : ${data.url}`,
      ];
      return toolResult(text.join('\n'), data);
    },
  );
}
