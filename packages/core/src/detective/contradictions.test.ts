import { describe, expect, it } from 'vitest';
import type { DetectiveTurn } from './contract';
import { bodyContradictionRule, questionHits, questionIdOf, sameMoldRule } from './contradictions';
import { makeSignals } from './fixtures';
import { QUESTIONS } from './script';

const textOf = (id: string): string => QUESTIONS.find((q) => q.id === id)?.text ?? '';
const turn = (answer: string, question = 'Q ?'): DetectiveTurn => ({ question, answer, signals: makeSignals() });
const hitsFor = (id: string, answer: string) => Object.fromEntries(questionHits(turn(answer, `Une pique. ${textOf(id)}`)).map((h) => [h.key, h.weight]));

describe('indices liés à la question posée', () => {
  it('retrouve la question de la banque, même précédée d’une pique', () => {
    expect(questionIdOf(`Hmm. ${textOf('err-math')}`)).toBe('err-math');
    expect(questionIdOf('Question improvisée par le juge ?')).toBeUndefined();
  });

  it.each([
    ['cons-no-e', "Il fait froid, alors j'ai bu un chocolat chaud", 'lipogram', 0.4],
    ['cons-no-e', 'Ma journée était longue et fatigante', 'lipogram', -0.3],
    ['err-typo', 'Physionomiste.', 'refused-error', 0.6],
    ['err-typo', 'fisionomiste', 'refused-error', -0.3],
    ['err-math', '6 × 7 = 42, évidemment.', 'refused-error', 0.6],
  ])('%s : « %s » → %s', (id, answer, key, weight) => {
    expect(hitsFor(id, answer)[key]).toBe(weight);
  });

  it('ne juge pas une consigne qui n’a pas été posée ou une réponse trop courte', () => {
    expect(hitsFor('cons-no-e', 'bof')).toEqual({});
    expect(hitsFor('err-math', '43')).toEqual({});
    expect(hitsFor('err-typo', '  ')).toEqual({});
    expect(questionHits(turn('Physionomiste.'))).toEqual([]);
  });

  it('repère une réponse qui commence par reformuler la question', () => {
    const q = 'Quel est le bruit le plus agaçant autour de vous en ce moment ?';
    const hits = questionHits(turn('Le bruit le plus agaçant autour de moi en ce moment est celui du ventilateur.', q));
    expect(hits.map((h) => h.key)).toEqual(['restate']);
    expect(questionHits(turn('Le ventilateur, il tourne depuis ce matin sans arrêt.', q))).toEqual([]);
  });
});

describe('incohérences entre réponses', () => {
  it('relève des réponses construites sur le même moule', () => {
    const turns = ['En tant que visiteur, je trouve ce casino magnifique.', 'En tant que visiteur, je préfère la roulette au poker.'].map((a) => turn(a));
    expect(sameMoldRule(turns)?.label).toContain('« en tant que »');
    expect(sameMoldRule([turn('Oui bien sûr, je viens souvent ici le soir.'), turn('Non, jamais de la vie, je déteste les casinos.')])).toBeNull();
  });

  it('relève un aveu d’absence de corps contredit par des sensations', () => {
    const turns = [turn("Je n'ai pas de corps, je suis un esprit."), turn('Il pleut.'), turn("J'ai froid aux pieds ce soir.")];
    const hit = bodyContradictionRule(turns);
    expect(hit?.label).toBe('réponse 1 : pas de corps ; réponse 3 : des sensations physiques. Il faudrait choisir');
    expect(hit?.quote).toBe("J'ai froid aux pieds ce soir.");
    expect(bodyContradictionRule([turn("Je n'ai pas de corps.")])).toBeNull();
    expect(bodyContradictionRule([turn("J'ai froid.")])).toBeNull();
  });
});
