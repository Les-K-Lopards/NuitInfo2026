import { ResourceTemplate } from '@modelcontextprotocol/server';
import type { McpServer } from '@modelcontextprotocol/server';

import type { Exhibit } from '@mnemosyne/core/museum';

import type { McpDeps } from './deps';
import { FICTION_NOTICE } from './tools/schemas';

export const EXHIBIT_URI_PREFIX = 'mnemosyne://exhibits/';

/** One exhibit label as Markdown, the way a client attaches it as context. */
export function exhibitMarkdown(exhibit: Exhibit, url: string): string {
  const sources = exhibit.sources.map((source) => `- [${source.label}](${source.url})`);
  return [
    `# ${exhibit.title} (${exhibit.year})`,
    ...(exhibit.era === 'future' ? ['', `> ${FICTION_NOTICE}`] : []),
    '',
    exhibit.story,
    '',
    '## Version FALC',
    exhibit.easyRead,
    '',
    '## Pourquoi ça compte',
    exhibit.impact,
    ...(sources.length > 0 ? ['', '## Sources', ...sources] : []),
    '',
    `Page de l’œuvre : ${url}`,
  ].join('\n');
}

export function registerResources(server: McpServer, deps: McpDeps): void {
  server.registerResource(
    'exhibit',
    new ResourceTemplate(`${EXHIBIT_URI_PREFIX}{id}`, {
      list: () =>
        Promise.resolve({
          resources: deps.museum.exhibits.map((exhibit) => ({
            uri: `${EXHIBIT_URI_PREFIX}${exhibit.id}`,
            name: `${exhibit.year} · ${exhibit.title}`,
            mimeType: 'text/markdown',
          })),
        }),
    }),
    {
      title: 'Cartel d’une œuvre de Mnémosyne',
      description: 'Le cartel complet d’une œuvre (histoire, FALC, impact, sources), à joindre comme contexte. / Full exhibit label.',
      mimeType: 'text/markdown',
    },
    (uri, { id }) => {
      const exhibit = typeof id === 'string' ? deps.museum.getExhibit(id) : undefined;
      if (!exhibit) throw new Error(`Œuvre inconnue : ${uri.href.slice(0, 120)}`);
      const text = exhibitMarkdown(exhibit, deps.links.exhibit(exhibit.id));
      return Promise.resolve({ contents: [{ uri: uri.href, mimeType: 'text/markdown', text }] });
    },
  );
}
