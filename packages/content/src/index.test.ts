import { describe, expect, it } from 'vitest';
import {
  bluffs,
  exhibitSchema,
  exhibitions,
  exhibits,
  getCopy,
  getExhibit,
  getRoom,
  rooms,
  tours,
} from './index';

describe('@mnemosyne/content', () => {
  it('charge et valide toutes les données', () => {
    expect(rooms).toHaveLength(6);
    expect(exhibits.length).toBeGreaterThanOrEqual(2);
    expect(tours.length).toBeGreaterThanOrEqual(1);
    expect(exhibitions.length).toBeGreaterThanOrEqual(1);
    expect(bluffs.length).toBeGreaterThanOrEqual(2);
  });

  it('référence uniquement des œuvres existantes', () => {
    const ids = new Set(exhibits.map((exhibit) => exhibit.id));
    const references = [...tours, ...exhibitions].flatMap((item) => item.exhibitIds);
    expect(references.every((id) => ids.has(id))).toBe(true);
  });

  it.each([
    ['getExhibit', () => getExhibit('iphone-2007')?.year, 2007],
    ['getExhibit inconnu', () => getExhibit('inconnu'), undefined],
    ['getRoom', () => getRoom('espace')?.id, 'espace'],
    ['getRoom inconnu', () => getRoom('inconnu'), undefined],
  ])('%s', (_label, read, expected) => {
    expect(read()).toBe(expected);
  });

  it('renvoie un objet vide pour des textes absents', () => {
    expect(getCopy('hall')).toEqual({});
  });

  it('refuse une œuvre archive sans source', () => {
    const archive = { ...exhibits[0], era: 'archive', sources: [] };
    expect(exhibitSchema.safeParse(archive).success).toBe(false);
  });
});
