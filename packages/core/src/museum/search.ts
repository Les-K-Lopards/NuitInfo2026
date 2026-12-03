import type { Era, Exhibit, RoomId } from './types';

export interface ExhibitQuery {
  text?: string;
  roomId?: RoomId;
  era?: Era;
  yearFrom?: number;
  yearTo?: number;
}

const COMBINING_MARKS = /[̀-ͯ]/g;
const SEPARATORS = /[^a-z0-9]+/;

/** Minuscules sans accents : « Éolienne » et « eolienne » se retrouvent. */
export function normalizeText(value: string): string {
  return value.normalize('NFD').replace(COMBINING_MARKS, '').toLowerCase();
}

/** Découpe une requête en mots normalisés (les mots vides d'une lettre sont ignorés). */
export function tokenize(value: string): string[] {
  return normalizeText(value)
    .split(SEPARATORS)
    .filter((token) => token.length > 1);
}

interface WeightedField {
  weight: number;
  text: string;
}

function weightedFields(exhibit: Exhibit): WeightedField[] {
  return [
    { weight: 5, text: normalizeText(exhibit.title) },
    { weight: 3, text: normalizeText([...exhibit.tags, ...exhibit.people].join(' ')) },
    { weight: 2, text: normalizeText(exhibit.summary) },
    { weight: 1, text: normalizeText([exhibit.story, exhibit.impact, exhibit.easyRead].join(' ')) },
  ];
}

/**
 * Score de pertinence : chaque mot de la requête doit apparaître dans au moins un champ,
 * sinon l'œuvre est écartée (score 0). Le titre pèse plus que les tags, puis le résumé, puis le texte long.
 */
export function scoreExhibit(exhibit: Exhibit, tokens: readonly string[]): number {
  const fields = weightedFields(exhibit);
  let score = 0;
  for (const token of tokens) {
    const tokenScore = fields.reduce(
      (sum, field) => (field.text.includes(token) ? sum + field.weight : sum),
      0,
    );
    if (tokenScore === 0) {
      return 0;
    }
    score += tokenScore;
  }
  return score;
}

function matchesFilters(exhibit: Exhibit, query: ExhibitQuery): boolean {
  if (query.roomId !== undefined && exhibit.roomId !== query.roomId) {
    return false;
  }
  if (query.era !== undefined && exhibit.era !== query.era) {
    return false;
  }
  if (query.yearFrom !== undefined && exhibit.year < query.yearFrom) {
    return false;
  }
  return query.yearTo === undefined || exhibit.year <= query.yearTo;
}

function chronological(a: Exhibit, b: Exhibit): number {
  return a.year - b.year || a.title.localeCompare(b.title, 'fr') || a.id.localeCompare(b.id);
}

/**
 * Recherche plein texte (sans accents, insensible à la casse) et filtres combinés.
 * Sans texte : toutes les œuvres filtrées, par ordre chronologique.
 * Avec texte : les œuvres qui contiennent tous les mots, les plus pertinentes d'abord.
 */
export function searchExhibits(exhibits: readonly Exhibit[], query: ExhibitQuery): Exhibit[] {
  const filtered = exhibits.filter((exhibit) => matchesFilters(exhibit, query));
  const tokens = tokenize(query.text ?? '');
  if (tokens.length === 0) {
    return [...filtered].sort(chronological);
  }
  return filtered
    .map((exhibit) => ({ exhibit, score: scoreExhibit(exhibit, tokens) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || chronological(a.exhibit, b.exhibit))
    .map((entry) => entry.exhibit);
}
