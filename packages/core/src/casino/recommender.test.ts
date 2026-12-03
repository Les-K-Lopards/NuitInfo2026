import { describe, expect, it } from 'vitest';
import {
  computeWheel,
  formatProbability,
  reinforceInterests,
  scoreRooms,
  softmax,
  WHEEL_PARAMS,
  WHEEL_ROOMS,
} from './recommender';
import { CATALOG, makeProfile } from './test-fixtures';

const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

function probabilityOf(wheel: ReturnType<typeof computeWheel>, roomId: string): number {
  return wheel.find((s) => s.roomId === roomId)?.probability ?? Number.NaN;
}

describe('computeWheel', () => {
  it('donne une case par salle, probabilités sommant à 1', () => {
    const wheel = computeWheel(makeProfile({ interests: { climat: 3 } }), CATALOG);
    expect(wheel.map((s) => s.roomId)).toEqual(WHEEL_ROOMS);
    expect(sum(wheel.map((s) => s.probability))).toBeCloseTo(1, 10);
  });

  it('est uniforme pour un visiteur sans profil', () => {
    for (const segment of computeWheel(makeProfile(), CATALOG)) {
      expect(segment.probability).toBeCloseTo(1 / WHEEL_ROOMS.length, 10);
    }
  });

  it('favorise les salles liées aux intérêts et explique pourquoi', () => {
    const wheel = computeWheel(makeProfile({ interests: { Climat: 5, énergie: 2 } }), CATALOG);
    const climate = wheel.find((s) => s.roomId === 'climat-energie');
    expect(climate?.probability).toBe(Math.max(...wheel.map((s) => s.probability)));
    expect(climate?.reason).toContain('climat');
  });

  it('garde à chaque salle au moins sa part de hasard ε / N', () => {
    const wheel = computeWheel(makeProfile({ interests: { ia: 100 } }), CATALOG);
    for (const segment of wheel) {
      expect(segment.probability).toBeGreaterThanOrEqual(WHEEL_PARAMS.epsilon / WHEEL_ROOMS.length);
    }
  });

  it('donne un bonus de découverte aux salles peu visitées', () => {
    const visited = ['falcon', 'jwst'];
    const wheel = computeWheel(makeProfile({ visited }), CATALOG);
    expect(probabilityOf(wheel, 'espace')).toBeLessThan(probabilityOf(wheel, 'sante-vivant'));
    expect(wheel.find((s) => s.roomId === 'sante-vivant')?.reason).toContain('découverte');
    expect(wheel.find((s) => s.roomId === 'espace')?.reason).toContain('hasard');
  });

  it('se rabat sur les intérêts par salle sans catalogue', () => {
    const wheel = computeWheel(makeProfile({ interests: { espace: 1 } }));
    expect(probabilityOf(wheel, 'espace')).toBeGreaterThan(probabilityOf(wheel, 'numerique-ia'));
    expect(wheel.find((s) => s.roomId === 'espace')?.reason).toContain('intérêt pour cette salle');
  });
});

describe('scoreRooms', () => {
  it('expose affinité, nouveauté et tags dominants', () => {
    const rooms = scoreRooms(makeProfile({ interests: { ia: 2, jeux: 1 }, visited: ['alphago'] }), CATALOG);
    const ai = rooms.find((r) => r.roomId === 'numerique-ia');
    expect(ai).toMatchObject({ novelty: 0.5, topTags: ['ia', 'jeux'] });
    expect(ai?.affinity).toBeCloseTo((1.5 + 1) / 2, 10);
  });
});

describe('outils', () => {
  it('softmax est stable avec de grandes valeurs', () => {
    const p = softmax([1000, 1000], 0.1);
    expect(p).toEqual([0.5, 0.5]);
  });

  it('formatProbability arrondit au pour cent', () => {
    expect(formatProbability(0.234)).toBe('23 %');
  });

  it('reinforceInterests oublie un peu et renforce les tags lus', () => {
    const next = reinforceInterests({ climat: 1, ia: 0.5 }, ['IA', 'ia', 'espace'], 1);
    expect(next.climat).toBeCloseTo(WHEEL_PARAMS.decay, 10);
    expect(next.ia).toBeCloseTo(0.5 * WHEEL_PARAMS.decay + WHEEL_PARAMS.learningRate, 10);
    expect(next.espace).toBeCloseTo(WHEEL_PARAMS.learningRate, 10);
  });

  it('reinforceInterests borne le signal dans [0, 1]', () => {
    expect(reinforceInterests({}, ['a'], 9).a).toBeCloseTo(WHEEL_PARAMS.learningRate, 10);
    expect(reinforceInterests({}, ['a'], -2).a).toBe(0);
  });
});
