import { describe, expect, it } from 'vitest';
import type { Evidence } from './contract';
import { turnOf } from './evidence';
import { humanSignals, makeSignals, turnsFrom } from './fixtures';
import {
  analyzeTurn,
  buildVerdict,
  capTurn,
  labelFor,
  logOdds,
  probabilityFromEvidence,
  sessionEvidence,
  topReasons,
  verdictLimits,
} from './scoring';

const ev = (id: string, weight: number): Evidence => ({ id, weight, reason: `raison ${id}` });
const CTX = { answers: 8, assistiveTech: false, early: false, typingObserved: true };

describe('scoring', () => {
  it('additionne les log-odds et passe par la sigmoïde tempérée', () => {
    expect(logOdds([ev('a:1', 1), ev('b:1', -0.4)])).toBeCloseTo(0.6);
    expect(probabilityFromEvidence([])).toBe(0.5);
    expect(probabilityFromEvidence([ev('a:1', 3)])).toBeGreaterThan(0.9);
    expect(probabilityFromEvidence([ev('a:1', -3)])).toBeLessThan(0.1);
  });

  it('plafonne le poids d’une seule réponse', () => {
    expect(capTurn([ev('a:1', 1)])).toEqual([ev('a:1', 1)]);
    expect(logOdds(capTurn([ev('a:1', 3), ev('b:1', 2)]))).toBeCloseTo(2.5);
    expect(logOdds(capTurn([ev('a:1', -4)]))).toBeCloseTo(-2.5);
  });

  it.each([
    [0.9, 'ia'],
    [0.75, 'ia'],
    [0.5, 'indecis'],
    [0.25, 'humain'],
    [0.1, 'humain'],
  ] as const)('étiquette %d → %s', (p, label) => {
    expect(labelFor(p)).toBe(label);
  });

  it('choisit les raisons du camp gagnant, les plus fortes d’abord', () => {
    const all = [ev('a:1', 0.3), ev('b:1', 2), ev('c:2', -1), ev('d:3', 0.8), ev('e:4', 0.5)];
    expect(topReasons(all, 'ia')).toEqual(['raison b:1', 'raison d:3', 'raison e:4']);
    expect(topReasons(all, 'humain')).toEqual(['raison c:2']);
    expect(topReasons(all, 'indecis')).toEqual(['raison b:1', 'raison c:2', 'raison d:3']);
    expect(topReasons([], 'indecis')).toEqual([]);
  });

  it('préfère trois raisons différentes à trois fois la même', () => {
    const all = [ev('paste:1', 1.8), ev('paste:2', 1.1), ev('paste:3', 0.6), ev('em-dash:2', 0.7)];
    expect(topReasons(all, 'ia')).toEqual(['raison paste:1', 'raison em-dash:2', 'raison paste:2']);
  });

  it('avoue ses limites selon le contexte', () => {
    const conflicting = [ev('a:1', 2), ev('b:2', -2)];
    const limits = verdictLimits(conflicting, 'indecis', { answers: 5, assistiveTech: true, early: true, typingObserved: false });
    expect(limits).toHaveLength(7);
    expect(limits.join(' ')).toContain('contradictoires : 2.0 points');
    expect(verdictLimits([ev('a:1', 3)], 'ia', CTX)).toHaveLength(2);
  });

  it('construit un verdict complet', () => {
    const verdict = buildVerdict([ev('a:1', 2), ev('b:2', 2)], CTX);
    expect(verdict.label).toBe('ia');
    expect(verdict.reasons).toEqual(['raison a:1', 'raison b:2']);
    expect(verdict.limits.length).toBeGreaterThanOrEqual(2);
  });

  it('analyse une réponse en combinant texte et frappe', () => {
    const ids = analyzeTurn({ question: 'Q ?', answer: 'Oui — bien sûr.', signals: makeSignals({ tabSwitches: 1 }) }, 2).map((e) => e.id);
    expect(ids).toEqual(expect.arrayContaining(['em-dash:2', 'tab-switch:2']));
  });

  it('repère la régularité sur l’ensemble des réponses', () => {
    const steady = Array.from({ length: 4 }, () => 'Une réponse soignée de vingt mots environ, écrite avec régularité et application, comme un bon élève appliqué et sérieux.');
    const ids = sessionEvidence(turnsFrom(steady, humanSignals)).map((e) => e.id);
    expect(ids).toEqual(['uniform-lengths:0', 'constant-rigor:0', 'same-mold:0']);
    expect(sessionEvidence(turnsFrom(steady, humanSignals))[0]?.reason).toMatch(/^Sur l’ensemble : /);
    expect(sessionEvidence(turnsFrom(['ok', 'non', 'bof'], humanSignals))).toEqual([]);
  });

  it('retrouve le numéro de réponse d’un indice', () => {
    expect(turnOf(ev('paste:7', 1))).toBe(7);
    expect(turnOf(ev('uniform-lengths:0', 1))).toBe(0);
    expect(turnOf(ev('sans-numero', 1))).toBe(0);
  });
});
