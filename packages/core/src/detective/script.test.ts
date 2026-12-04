import { describe, expect, it } from 'vitest';
import { MAX_QUESTION_CHARS } from './schemas';
import { NEUTRAL_TAUNTS, OPENING, QUESTIONS, TAUNTS, VERDICT_LINES } from './script';

const everyLine = [
  OPENING,
  ...QUESTIONS.map((q) => q.text),
  ...Object.values(TAUNTS).flat(),
  ...NEUTRAL_TAUNTS,
  ...Object.values(VERDICT_LINES),
];

describe('script d’Argus', () => {
  it('donne un identifiant unique à chaque question', () => {
    const ids = QUESTIONS.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('garde chaque réplique assez courte pour tenir dans une requête', () => {
    for (const line of everyLine) expect(line.length).toBeLessThan(MAX_QUESTION_CHARS / 3);
  });

  it('ne contient aucune réplique vide ni lien', () => {
    for (const line of everyLine) {
      expect(line.trim()).not.toBe('');
      expect(line).not.toMatch(/https?:/);
    }
  });

  it('propose au moins deux piques par défaut pour ne pas se répéter', () => {
    expect(NEUTRAL_TAUNTS.length).toBeGreaterThanOrEqual(2);
  });
});
