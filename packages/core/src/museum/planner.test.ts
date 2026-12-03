import { describe, expect, it } from 'vitest';
import { createRng } from '../shared/rng';
import { CATALOG, makeExhibit, makeProfile } from '../casino/test-fixtures';
import { exhibitScorer, normalizeInterests, planTour, PLANNER, tourLink, type PlanTourInput } from './planner';

function input(overrides: Partial<PlanTourInput> = {}): PlanTourInput {
  return { profile: makeProfile(), minutes: 20, exhibits: CATALOG, ...overrides };
}

const yearsOf = (ids: readonly string[]) => ids.map((id) => CATALOG.find((e) => e.id === id)?.year ?? 0);

describe('planTour', () => {
  it('est reproductible à graine fixe', () => {
    expect(planTour(input(), createRng(1))).toEqual(planTour(input(), createRng(1)));
  });

  it.each([
    ['tous', 20, 5, 20],
    ['enfants', 20, 6, 18],
    ['experts', 30, 5, 30],
  ] as const)('public %s, %i min ⇒ %i étapes, %i min annoncées', (audience, minutes, stops, duration) => {
    const tour = planTour(input({ profile: makeProfile({ audience }), minutes }), createRng(2));
    expect(tour.exhibitIds).toHaveLength(stops);
    expect(tour.durationMinutes).toBe(duration);
    expect(tour.audience).toBe(audience);
  });

  it.each([
    [1, 1],
    [10_000, CATALOG.length],
  ])('borne la durée (%i min ⇒ %i étapes)', (minutes, stops) => {
    expect(planTour(input({ minutes }), createRng(3)).exhibitIds).toHaveLength(stops);
  });

  it('ne dépasse pas le nombre maximal d’étapes', () => {
    const big = Array.from({ length: 30 }, (_, i) => makeExhibit(`e${i}`, 'espace'));
    expect(planTour(input({ exhibits: big, minutes: 180 }), createRng(4)).exhibitIds).toHaveLength(PLANNER.maxStops);
  });

  it('suit l’ordre du temps, sans doublon', () => {
    const { exhibitIds } = planTour(input({ minutes: 40 }), createRng(5));
    const years = yearsOf(exhibitIds);
    expect(years).toEqual([...years].sort((a, b) => a - b));
    expect(new Set(exhibitIds).size).toBe(exhibitIds.length);
  });

  it('privilégie nettement les intérêts demandés', () => {
    const rng = createRng(6);
    let hits = 0;
    for (let i = 0; i < 30; i += 1) {
      const { exhibitIds } = planTour(input({ minutes: 8, interests: [' Espace '] }), rng);
      hits += exhibitIds.filter((id) => id === 'falcon' || id === 'jwst').length;
    }
    expect(hits).toBeGreaterThan(40);
  });

  it('mêle archives et futurs quand le tirage ne donne qu’une ère', () => {
    const archives = Array.from({ length: 6 }, (_, i) => makeExhibit(`a${i}`, 'espace', { tags: ['x'] }));
    const future = makeExhibit('f', 'espace', { era: 'future', year: 2040 });
    const tour = planTour(input({ exhibits: [...archives, future], minutes: 12, interests: ['x'] }), createRng(7));
    expect(tour.exhibitIds).toContain('f');
    expect(tour.exhibitIds).toHaveLength(3);
  });

  it('décrit la visite et gère un catalogue vide', () => {
    const tour = planTour(input({ interests: ['climat'] }), createRng(8));
    expect(tour.title).toBe('Visite sur mesure : climat');
    expect(tour.description).toMatch(/^5 œuvres choisies pour vous, de \d{4} à \d{4}/);
    expect(tour.id).toMatch(/^sur-mesure-[0-9a-z]+$/);
    const empty = planTour(input({ exhibits: [] }), createRng(8));
    expect(empty).toMatchObject({ exhibitIds: [], durationMinutes: 0, title: 'Visite sur mesure : vos curiosités' });
    expect(empty.description).toContain('Aucune œuvre');
  });
});

describe('exhibitScorer', () => {
  it('additionne intérêts, demande explicite et nouveauté', () => {
    const score = exhibitScorer(makeProfile({ interests: { ia: 1 }, visited: ['alphago'] }), ['jeux']);
    const alphago = CATALOG.find((e) => e.id === 'alphago');
    const tutor = CATALOG.find((e) => e.id === 'ia-tuteur');
    expect(alphago && score(alphago)).toBe(1 + PLANNER.requestedBonus);
    expect(tutor && score(tutor)).toBe(1 + PLANNER.noveltyBonus);
  });
});

describe('normalizeInterests', () => {
  it('ramène les poids dans [0, 1]', () => {
    const map = normalizeInterests({ ' IA ': 4, climat: 2, bruit: -3, nan: Number.NaN });
    expect(Object.fromEntries(map)).toEqual({ ia: 1, climat: 0.5, bruit: 0, nan: 0 });
    expect(Object.fromEntries(normalizeInterests({ vide: 0 }))).toEqual({ vide: 0 });
  });
});

describe('tourLink', () => {
  it('construit le lien profond /visite', () => {
    expect(tourLink({ exhibitIds: ['a', 'b'], title: 'Ma visite' })).toBe('/visite?ids=a%2Cb&titre=Ma+visite');
  });
});
