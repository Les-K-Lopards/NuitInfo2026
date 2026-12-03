import { describe, expect, it } from 'vitest';
import type { DetectiveTurn, Evidence } from './contract';
import { offlineLine, pickQuestion, pickTaunt, seedFrom, shorten } from './director';
import { AI_ANSWERS, HUMAN_ANSWERS, humanSignals, makeSignals, pastedSignals, turnsFrom } from './fixtures';
import { NEUTRAL_TAUNTS, OPENING, QUESTIONS, STRATEGY_ORDER, VERDICT_LINES } from './script';
import { assess } from './session';

const ev = (id: string, weight: number, quote?: string): Evidence => ({ id, weight, reason: id, ...(quote ? { quote } : {}) });
const turn = (answer: string, question = 'Q ?'): DetectiveTurn => ({ question, answer, signals: makeSignals() });

describe('mise en scène hors ligne d’Argus', () => {
  it('tire une graine stable des réponses', () => {
    expect(seedFrom([turn('abc')])).toBe(seedFrom([turn('abc')]));
    expect(seedFrom([turn('abc')])).not.toBe(seedFrom([turn('abd')]));
    expect(seedFrom([])).toBe(0x811c9dc5);
  });

  it.each([
    ['court', 'court'],
    ['un deux trois quatre cinq six sept huit neuf dix onze douze', 'un deux trois quatre cinq six sept huit…'],
    ['x'.repeat(50), `${'x'.repeat(40)}…`],
  ])('raccourcit « %s »', (text, expected) => {
    expect(shorten(text)).toBe(expected);
  });

  it('pique sur l’indice le plus fort de la dernière réponse, en le citant', () => {
    const evidence = [ev('semicolon:2', 0.3), ev('ai-disclosure:2', 2.5, "En tant qu'IA"), ev('paste:1', 1.8)];
    expect(pickTaunt(evidence, 2, 0)).toContain("« En tant qu'IA »");
  });

  it.each([
    [ev('length:1', 0.8), 'pavé'],
    [ev('length:1', -0.4), 'Court et efficace'],
    [ev('speed:1', -0.3), 'Tranquille'],
    [ev('manipulation:1', 0.8), 'Joli essai'],
  ])('choisit la pique selon le sens de l’indice (%#)', (evidence, expected) => {
    expect(pickTaunt([evidence], 1, 0)).toContain(expected);
  });

  it('retombe sur une pique neutre sans indice connu', () => {
    expect(pickTaunt([ev('inconnu:1', 1)], 1, 0)).toBe('Hmm. Rien qui vous trahisse… pour l’instant.');
    expect(pickTaunt([], 1, 1)).toBe('Je vous observe. Continuez.');
  });

  it('suit l’ordre des stratégies et ne repose jamais une question', () => {
    const first = pickQuestion([], 0);
    expect(first.strategy).toBe(STRATEGY_ORDER[0]);
    const again = pickQuestion([turn('ok', `Une pique. ${first.text}`)], 0);
    expect(again.text).not.toBe(first.text);
  });

  it('rappelle une réponse précédente quand vient la stratégie « rappel »', () => {
    const turns = ['du café brûlé', 'un mug ébréché', 'il est minuit'].map((a, i) => turn(a, `q${i}`));
    const question = pickQuestion(turns, 0);
    expect(question.strategy).toBe('rappel');
    expect(question.text).toContain('« du café brûlé »');
  });

  it('saute la stratégie « rappel » sans réponse assez longue', () => {
    const turns = ['ok', 'non', 'bof'].map((a, i) => turn(a, `q${i}`));
    expect(pickQuestion(turns, 0).strategy).toBe('meta');
  });

  it('improvise quand toutes les questions ont été posées', () => {
    const turns = QUESTIONS.map((q) => turn('ok', q.text));
    expect(pickQuestion(turns, 0).id).toBe('fallback');
  });

  it('ouvre l’interrogatoire par la présentation et une première question', () => {
    const line = offlineLine([], assess([]));
    expect(line.reply.startsWith(OPENING)).toBe(true);
    expect(line.question?.strategy).toBe('sensoriel');
  });

  it('enchaîne pique et question en cours de partie', () => {
    const turns = turnsFrom(HUMAN_ANSWERS.slice(0, 2), humanSignals);
    const line = offlineLine(turns, assess(turns));
    expect(line.question).toBeDefined();
    expect(line.reply).toBe(`${line.taunt} ${line.question?.text}`);
  });

  it('conclut par la réplique du verdict', () => {
    const turns = turnsFrom(AI_ANSWERS.slice(0, 5), pastedSignals);
    const line = offlineLine(turns, assess(turns));
    expect(line.question).toBeUndefined();
    expect(line.reply.endsWith(VERDICT_LINES.ia)).toBe(true);
  });
});

describe('piques des consignes', () => {
  it.each([
    [ev('refused-error:1', 0.6), 'détestent se tromper'],
    [ev('refused-error:1', -0.3), 'Belle faute'],
    [ev('lipogram:1', 0.4), 'Pas un seul'],
    [ev('restate:1', 0.5), 'reformulez'],
  ])('pique adaptée (%#)', (evidence, expected) => {
    expect(pickTaunt([evidence], 1, 0)).toContain(expected);
  });
});

describe('pas de redite', () => {
  it('passe à l’indice suivant quand la pique a déjà été dite', () => {
    const evidence = [ev('no-typing:2', 2), ev('em-dash:2', 0.7)];
    const said = ['Le texte est apparu sans une seule touche. Télépathie ou téléguidage ? Question ?'];
    expect(pickTaunt(evidence, 2, 0, said)).toContain('tiret cadratin');
  });

  it('varie les piques neutres, puis accepte de se répéter quand tout a été dit', () => {
    expect(pickTaunt([], 1, 0, ['Hmm. Rien qui vous trahisse… pour l’instant.'])).toBe('Je vous observe. Continuez.');
    expect(pickTaunt([], 1, 0, [NEUTRAL_TAUNTS.join(' ')])).toBe(NEUTRAL_TAUNTS[0]);
  });
});
