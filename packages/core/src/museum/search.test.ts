import { describe, expect, it } from 'vitest';
import { makeExhibit } from './search.fixtures';
import { normalizeText, scoreExhibit, searchExhibits, tokenize } from './search';

const crispr = makeExhibit({
  id: 'crispr',
  title: 'Les ciseaux génétiques CRISPR',
  year: 2012,
  roomId: 'sante-vivant',
  tags: ['génome'],
});
const exhibits = [
  crispr,
  makeExhibit({
    id: 'rosetta',
    title: 'Rosetta et Philae',
    year: 2014,
    roomId: 'espace',
    summary: 'Une sonde se pose sur une comète.',
  }),
  makeExhibit({
    id: 'ocean',
    title: 'Océans réparés',
    year: 2041,
    era: 'future',
    roomId: 'climat-energie',
    story: 'Les récifs coralliens renaissent.',
  }),
  makeExhibit({
    id: 'webb',
    title: 'Le télescope James Webb',
    year: 2021,
    roomId: 'espace',
    people: ['NASA', 'ESA'],
  }),
];

const ids = (list: readonly { id: string }[]) => list.map((item) => item.id);

describe('normalizeText et tokenize', () => {
  it('retire les accents et la casse', () => {
    expect(normalizeText('Éolienne Géante')).toBe('eolienne geante');
  });

  it('découpe sur la ponctuation et ignore les mots d’une lettre', () => {
    expect(tokenize("L'ARN, à la une !")).toEqual(['arn', 'la', 'une']);
  });
});

describe('searchExhibits', () => {
  it('renvoie tout par ordre chronologique sans requête', () => {
    expect(ids(searchExhibits(exhibits, {}))).toEqual(['crispr', 'rosetta', 'webb', 'ocean']);
  });

  it.each([
    [{ roomId: 'espace' as const }, ['rosetta', 'webb']],
    [{ era: 'future' as const }, ['ocean']],
    [{ yearFrom: 2014, yearTo: 2021 }, ['rosetta', 'webb']],
    [{ yearTo: 2012 }, ['crispr']],
    [{ text: '   ' }, ['crispr', 'rosetta', 'webb', 'ocean']],
  ])('filtre %o', (query, expected) => {
    expect(ids(searchExhibits(exhibits, query))).toEqual(expected);
  });

  it.each([
    ['genetique', ['crispr']],
    ['GÉNOME', ['crispr']],
    ['comete', ['rosetta']],
    ['coralliens', ['ocean']],
    ['esa', ['webb']],
    ['sonde inexistante', []],
  ])('trouve « %s »', (text, expected) => {
    expect(ids(searchExhibits(exhibits, { text }))).toEqual(expected);
  });

  it('combine texte et filtres', () => {
    expect(ids(searchExhibits(exhibits, { text: 'les', roomId: 'espace' }))).toEqual(['webb']);
  });

  it('classe le titre avant le texte long, puis par date', () => {
    const list = [
      makeExhibit({ id: 'b', year: 2030, era: 'future', story: 'un robot jardinier' }),
      makeExhibit({ id: 'a', year: 2008, title: 'Robot jardinier' }),
      makeExhibit({ id: 'c', year: 2007, story: 'robot' }),
    ];
    expect(ids(searchExhibits(list, { text: 'robot' }))).toEqual(['a', 'c', 'b']);
  });

  it('ne modifie pas la liste reçue', () => {
    const copy = [...exhibits];
    searchExhibits(exhibits, { text: 'espace' });
    expect(exhibits).toEqual(copy);
  });
});

describe('scoreExhibit', () => {
  it('vaut 0 si un mot manque', () => {
    expect(scoreExhibit(crispr, ['crispr', 'licorne'])).toBe(0);
  });

  it('additionne les poids des champs trouvés', () => {
    expect(scoreExhibit(makeExhibit({ id: 'x', title: 'Lune', summary: 'Lune' }), ['lune'])).toBe(
      7,
    );
  });
});
