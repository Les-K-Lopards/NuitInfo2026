import { describe, expect, it } from 'vitest';
import { calibrate, LABELLED_CASES, toTurns } from './calibration';

const rows = calibrate();
const honest = rows.filter((r) => !r.adversarial);

describe('calibration sur le jeu étiqueté', () => {
  it('démasque toutes les IA du jeu non adverse (collées, via MCP, déguisées)', () => {
    expect(honest.filter((r) => r.truth === 'ia').every((r) => r.label === 'ia')).toBe(true);
  });

  it('ne traite jamais d’IA un humain qui joue le jeu (au pire : indécis)', () => {
    expect(honest.filter((r) => r.truth === 'humain').map((r) => r.label)).not.toContain('ia');
  });

  it('reconnaît les humains au clavier', () => {
    const typed = rows.filter((r) => r.name.startsWith('Humain') && !r.name.includes('dictée') && !r.name.includes('vides'));
    expect(typed.map((r) => r.label)).toEqual(['humain', 'humain', 'humain']);
  });

  it('reste honnête sur une dictée déclarée : ni humain ni IA, faute d’indice', () => {
    expect(rows.find((r) => r.name.includes('case cochée'))).toMatchObject({ label: 'indecis', probabilityAi: 0.5 });
  });

  it('documente ses limites : dictée non déclarée et IA recopiée à la main le trompent', () => {
    const adversarial = rows.filter((r) => r.adversarial);
    expect(adversarial.map((r) => [r.name, r.correct])).toEqual([
      ['Humaine en dictée vocale (case oubliée)', false],
      ['IA recopiée à la main', false],
    ]);
  });

  it('ne se trompe jamais quand il tranche hors cas adverses, et s’abstient rarement', () => {
    const decided = honest.filter((r) => r.label !== 'indecis');
    expect(decided.every((r) => r.correct)).toBe(true);
    expect(1 - decided.length / honest.length).toBeLessThanOrEqual(0.25);
  });

  it('fabrique des tours numérotés avec des signaux cohérents', () => {
    const [first] = toTurns(LABELLED_CASES[0] ?? { name: '', truth: 'humain', production: 'typed-human', answers: [] });
    expect(first?.question).toBe('Question 1 ?');
    expect(first?.signals.keystrokes).toBeGreaterThan(0);
  });
});
