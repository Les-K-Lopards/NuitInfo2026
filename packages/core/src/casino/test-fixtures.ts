/** Fabriques de données de test du casino et du planificateur (aucun contenu réel). */
import type { BluffCard, Exhibit, RoomId, VisitorProfile } from '../museum/types';

export function makeExhibit(id: string, roomId: RoomId, overrides: Partial<Exhibit> = {}): Exhibit {
  return {
    id,
    title: `Œuvre ${id}`,
    year: 2010,
    era: 'archive',
    roomId,
    summary: `Résumé de ${id}`,
    story: `Récit de ${id}`,
    easyRead: `Facile à lire : ${id}`,
    impact: `Impact de ${id}`,
    people: [],
    tags: [],
    sources: [{ label: 'Source', url: 'https://example.org' }],
    image: { alt: `Illustration de ${id}`, motif: 'onde' },
    ...overrides,
  };
}

export function makeBluff(id: string, overrides: Partial<BluffCard> = {}): BluffCard {
  return { id, title: `Bluff ${id}`, year: 2015, claim: `Affirmation ${id}`, debunk: `Démenti ${id}`, ...overrides };
}

export function makeProfile(overrides: Partial<VisitorProfile> = {}): VisitorProfile {
  return {
    interests: {},
    visited: [],
    audience: 'tous',
    needs: { easyRead: false, audio: false, reducedMotion: false },
    ...overrides,
  };
}

/** Petit catalogue : 2 œuvres par salle, tags thématiques, archives et futurs. */
export const CATALOG: readonly Exhibit[] = [
  makeExhibit('crispr', 'sante-vivant', { year: 2012, tags: ['génétique', 'santé'] }),
  makeExhibit('organe-imprime', 'sante-vivant', { year: 2033, era: 'future', tags: ['santé'], sources: [] }),
  makeExhibit('accord-paris', 'climat-energie', { year: 2015, tags: ['climat', 'diplomatie'] }),
  makeExhibit('fusion', 'climat-energie', { year: 2041, era: 'future', tags: ['énergie', 'climat'], sources: [] }),
  makeExhibit('falcon', 'espace', { year: 2015, tags: ['fusée', 'espace'] }),
  makeExhibit('jwst', 'espace', { year: 2021, tags: ['télescope', 'espace'] }),
  makeExhibit('alphago', 'numerique-ia', { year: 2016, tags: ['ia', 'jeux'] }),
  makeExhibit('ia-tuteur', 'numerique-ia', { year: 2030, era: 'future', tags: ['ia', 'éducation'], sources: [] }),
  makeExhibit('mariage', 'societe-inclusion', { year: 2013, tags: ['droits'] }),
  makeExhibit('ville-inclusive', 'societe-inclusion', { year: 2038, era: 'future', tags: ['ville'], sources: [] }),
  makeExhibit('bitcoin', 'cabinet-curiosites', { year: 2009, tags: ['monnaie'], happyAccident: true }),
  makeExhibit('robot-poete', 'cabinet-curiosites', { year: 2044, era: 'future', tags: ['ia', 'art'], sources: [] }),
];
