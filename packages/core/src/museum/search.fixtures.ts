import type { Exhibit } from './types';

/** Fabrique d'œuvres pour les tests du musée : seuls les champs utiles au test sont précisés. */
export function makeExhibit(overrides: Partial<Exhibit> & Pick<Exhibit, 'id'>): Exhibit {
  return {
    title: `Œuvre ${overrides.id}`,
    year: 2010,
    era: 'archive',
    roomId: 'espace',
    summary: 'Résumé neutre.',
    story: 'Histoire neutre.',
    easyRead: 'Texte facile.',
    impact: 'Impact neutre.',
    people: [],
    tags: [],
    sources: [{ label: 'Source', url: 'https://example.org' }],
    image: { alt: 'Illustration', motif: 'orbit' },
    ...overrides,
  };
}
