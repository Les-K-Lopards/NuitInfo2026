import { describe, expect, it } from 'vitest';
import type { TypingSignals } from './contract';
import { makeSignals } from './fixtures';
import { extractTypingEvidence } from './typingFeatures';

const ANSWER_40 = 'x'.repeat(40);
const ANSWER_100 = 'y'.repeat(100);

function weightsOf(overrides: Partial<TypingSignals>, answer = ANSWER_40): Record<string, number> {
  return Object.fromEntries(extractTypingEvidence(makeSignals(overrides), answer, 2).map((e) => [e.id.split(':')[0], e.weight]));
}

describe('extractTypingEvidence', () => {
  it.each<[string, Partial<TypingSignals>, string, string, number]>([
    ['aucune frappe', { keystrokes: 0 }, ANSWER_40, 'no-typing', 2],
    ['collage majoritaire', { pastes: 1, pastedChars: 40, keystrokes: 1 }, ANSWER_40, 'paste', 1.8],
    ['collage partiel', { pastes: 2, pastedChars: 12 }, ANSWER_40, 'paste', 0.8],
    ['collage infime', { pastes: 1, pastedChars: 2 }, ANSWER_40, 'paste', 0.3],
    ['un onglet', { tabSwitches: 1 }, ANSWER_40, 'tab-switch', 0.4],
    ['beaucoup d’onglets', { tabSwitches: 9 }, ANSWER_40, 'tab-switch', 1.2],
    ['vitesse surhumaine', { msToFirstKey: 1000, msTotal: 2000 }, ANSWER_40, 'speed', 1.2],
    ['rythme humain', { msToFirstKey: 1000, msTotal: 20000 }, ANSWER_40, 'speed', -0.3],
    ['frappes manquantes', { keystrokes: 5 }, ANSWER_40, 'keystrokes', 1],
    ['corrections', { keystrokes: 45, backspaces: 5 }, ANSWER_40, 'corrections', -0.6],
    ['aucune correction', { keystrokes: 100, msTotal: 30000 }, ANSWER_100, 'corrections', 0.4],
    ['départ immédiat', { msToFirstKey: 300 }, ANSWER_40, 'instant-start', 0.3],
    ['pauses métronomiques', { pauseCv: 0.1 }, ANSWER_40, 'pauses', 0.8],
    ['pauses irrégulières', { pauseCv: 1.2 }, ANSWER_40, 'pauses', -0.4],
  ])('%s', (_name, overrides, answer, key, weight) => {
    expect(weightsOf(overrides, answer)[key]).toBe(weight);
  });

  it('ne dit rien d’une frappe ordinaire', () => {
    expect(extractTypingEvidence(makeSignals({ msTotal: 8000 }), ANSWER_40, 1)).toEqual([]);
  });

  it('ignore les réponses vides et les indices sans matière', () => {
    expect(extractTypingEvidence(makeSignals({ keystrokes: 0, pastes: 1, pastedChars: 3 }), '  ', 1)).toEqual([]);
    expect(weightsOf({ msToFirstKey: 5000, msTotal: 5000 })['speed']).toBeUndefined();
    expect(weightsOf({ keystrokes: 10, pauseCv: 0.1 })['pauses']).toBeUndefined();
    expect(weightsOf({ pauseCv: 0.5 })['pauses']).toBeUndefined();
    expect(weightsOf({ keystrokes: 45, backspaces: 0 })['corrections']).toBeUndefined();
  });

  it('atténue les indices de frappe quand une aide technique est déclarée', () => {
    const [e] = extractTypingEvidence(makeSignals({ tabSwitches: 1, assistiveTech: true }), ANSWER_40, 3);
    expect(e).toEqual({
      id: 'tab-switch:3',
      weight: 0.12,
      reason: 'Réponse 3 : 1 départ vers un autre onglet pendant la réponse (atténué : aide technique déclarée).',
    });
    expect(extractTypingEvidence(makeSignals({ keystrokes: 0, assistiveTech: true }), ANSWER_40, 3)).toEqual([]);
    const ids = extractTypingEvidence(makeSignals({ keystrokes: 5, assistiveTech: true }), ANSWER_40, 3).map((x) => x.id);
    expect(ids).not.toContain('keystrokes:3');
  });

  it('accorde le pluriel des collages et des onglets', () => {
    const reasons = extractTypingEvidence(makeSignals({ pastes: 2, pastedChars: 40, tabSwitches: 2 }), ANSWER_40, 1).map((e) => e.reason);
    expect(reasons.join(' ')).toContain('2 collages');
    expect(reasons.join(' ')).toContain('2 départs');
  });
});
