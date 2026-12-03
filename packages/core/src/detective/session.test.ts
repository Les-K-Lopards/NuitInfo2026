import { describe, expect, it } from 'vitest';
import type { DetectiveTurn } from './contract';
import { AI_ANSWERS, HUMAN_ANSWERS, humanSignals, makeSignals, pastedSignals, turnsFrom } from './fixtures';
import { assess, quitInterrogation, recordAnswer, remainingAnswers, shouldConclude, startInterrogation, type Interrogation } from './session';

function play(turns: readonly DetectiveTurn[]): Interrogation {
  return turns.reduce(recordAnswer, startInterrogation());
}

const neutral = (i: number): DetectiveTurn => ({ question: `Q${i} ?`, answer: 'Je crois que je préfère le thé au café', signals: makeSignals({ msTotal: 8000 }) });

describe('machine à états de l’interrogatoire', () => {
  it.each([
    [4, 0.99, false],
    [5, 0.95, true],
    [5, 0.05, true],
    [5, 0.6, false],
    [8, 0.5, true],
  ])('après %d réponses à p=%d, conclure : %s', (answers, p, expected) => {
    expect(shouldConclude(answers, p)).toBe(expected);
  });

  it('démasque une IA qui colle ses réponses dès la 5e réponse', () => {
    const state = play(turnsFrom(AI_ANSWERS, pastedSignals));
    expect(state.phase).toBe('concluded');
    expect(state.turns).toHaveLength(5);
    expect(state.assessment.verdict?.label).toBe('ia');
    expect(state.assessment.verdict?.reasons).toHaveLength(3);
    expect(state.assessment.verdict?.reasons[0]).toMatch(/^Réponse \d/);
    expect(state.assessment.verdict?.limits.join(' ')).toContain('dès la réponse 5');
  });

  it('reconnaît un humain qui tape, hésite et se corrige', () => {
    const state = play(turnsFrom(HUMAN_ANSWERS, humanSignals));
    expect(state.phase).toBe('concluded');
    expect(state.assessment.verdict?.label).toBe('humain');
    expect(state.assessment.probabilityAi).toBeLessThan(0.25);
  });

  it('va jusqu’à 8 réponses quand rien ne tranche, puis avoue son indécision', () => {
    const turns = Array.from({ length: 8 }, (_, i) => neutral(i));
    const seven = play(turns.slice(0, 7));
    expect(seven.phase).toBe('interrogating');
    expect(remainingAnswers(seven)).toEqual({ min: 0, max: 1 });
    const eight = recordAnswer(seven, turns[7] as DetectiveTurn);
    expect(eight.phase).toBe('concluded');
    expect(eight.assessment.verdict?.label).toBe('indecis');
    expect(eight.assessment.verdict?.limits.join(' ')).toContain('trop proche de 50 %');
  });

  it('laisse quitter à tout moment, puis ignore les réponses', () => {
    const quit = quitInterrogation(recordAnswer(startInterrogation(), neutral(1)));
    expect(quit.phase).toBe('quit');
    expect(recordAnswer(quit, neutral(2))).toBe(quit);
    expect(quitInterrogation(quit)).toBe(quit);
  });

  it('ignore les réponses après le verdict', () => {
    const done = play(turnsFrom(AI_ANSWERS, pastedSignals));
    expect(recordAnswer(done, neutral(9))).toBe(done);
    expect(quitInterrogation(done)).toBe(done);
  });

  it('démarre à 50 / 50 avec 5 à 8 réponses à venir', () => {
    const start = startInterrogation();
    expect(start.assessment.probabilityAi).toBe(0.5);
    expect(remainingAnswers(start)).toEqual({ min: 5, max: 8 });
  });

  it('n’évalue que les 8 premières réponses d’une requête sans état', () => {
    const turns = Array.from({ length: 11 }, (_, i) => neutral(i));
    const result = assess(turns);
    expect(result.done).toBe(true);
    expect(result.evidence.every((e) => Number(e.id.split(':')[1]) <= 8)).toBe(true);
  });

  it('intègre des indices externes (juge) dans le calcul', () => {
    const turns = [neutral(1)];
    const extra = [{ id: 'juge-1:1', weight: 2, reason: 'avis' }];
    expect(assess(turns, extra).evidence).toContainEqual(extra[0]);
    expect(assess(turns, extra).probabilityAi).toBeGreaterThan(assess(turns).probabilityAi);
  });

  it('signale une IA pilotée sans clavier (outil MCP) et l’aide technique', () => {
    const silent = AI_ANSWERS.map((answer) => ({ question: 'Q ?', answer, signals: makeSignals({ keystrokes: 0, msTotal: 0, msToFirstKey: 0, assistiveTech: true }) }));
    const result = assess(silent);
    expect(result.verdict?.label).toBe('ia');
    expect(result.verdict?.limits.join(' ')).toContain('Aucun signal de frappe');
    expect(result.verdict?.limits.join(' ')).toContain('Aide technique déclarée');
  });
});
