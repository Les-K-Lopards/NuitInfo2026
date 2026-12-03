import type { Exhibit } from '@mnemosyne/core/museum';

/** Test exhibit factory (fictional content, valid shape). */
export function makeExhibit(id: string, overrides: Partial<Exhibit> = {}): Exhibit {
  return {
    id,
    title: `Œuvre ${id}`,
    year: 2010,
    era: 'archive',
    roomId: 'numerique-ia',
    summary: `Résumé de ${id}.`,
    story: `Histoire longue de ${id}.`,
    easyRead: `Texte facile de ${id}.`,
    impact: `Impact de ${id}.`,
    people: [],
    tags: ['test'],
    sources: [{ label: `Source ${id}`, url: 'https://example.org/source' }],
    image: { alt: `Illustration de ${id}`, motif: 'test' },
    ...overrides,
  };
}

export const archiveExhibit = makeExhibit('archive-2010');
export const futureExhibit = makeExhibit('futur-2040', { year: 2040, era: 'future', sources: [] });

export function lookupOf(...known: Exhibit[]): (id: string) => Exhibit | undefined {
  return (id) => known.find((exhibit) => exhibit.id === id);
}
