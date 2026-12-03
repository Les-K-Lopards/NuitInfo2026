import { describe, expect, it } from 'vitest';
import { AI_ANSWERS, makeSignals, pastedSignals, turnsFrom } from './fixtures';
import { buildReport, percent, quoteBlock } from './report';
import { assess } from './session';

describe('procès-verbal Markdown', () => {
  it('cite le texte libre sans laisser passer titres ni balises', () => {
    expect(quoteBlock('# titre\n<b>gras</b>')).toBe('> # titre\n> &lt;b>gras&lt;/b>');
    expect(quoteBlock('  ')).toBe('> (silence)');
  });

  it('formate les pourcentages', () => {
    expect(percent(0.876)).toBe('88 %');
  });

  it('rédige un PV complet avec verdict, raisons, limites et indices par réponse', () => {
    const turns = turnsFrom(AI_ANSWERS.slice(0, 5), pastedSignals);
    const a = assess(turns);
    const md = buildReport({ turns, ...a, date: '4 décembre 2026', closing: 'Au revoir.' });
    expect(md).toContain('# Procès-verbal');
    expect(md).toContain('Date : 4 décembre 2026 · Réponses : 5');
    expect(md).toContain('**IA** — probabilité d’être une IA');
    expect(md).toContain('Limites reconnues :');
    expect(md).toContain('### Réponse 5');
    expect(md).toContain('**Argus :** Question 1 ?');
    expect(md).toMatch(/- \+\d\.\d{2} — Réponse 1/);
    expect(md).toContain('## Indices sur l’ensemble');
    expect(md).toContain('## Dernier mot d’Argus');
  });

  it('signale un interrogatoire interrompu et les réponses sans indice', () => {
    const turns = [{ question: 'Q ?', answer: 'Je crois que je préfère le thé au café', signals: makeSignals() }];
    const md = buildReport({ turns, evidence: [{ id: 'x:1', weight: -0.5, reason: 'r' }], probabilityAi: 0.4, date: 'hier' });
    expect(md).toContain('Interrogatoire interrompu avant le verdict (probabilité d’IA à ce stade : 40 %)');
    expect(md).toContain('- -0.50 — r');
    expect(md).not.toContain('Dernier mot');
    const empty = buildReport({ turns, evidence: [], probabilityAi: 0.5, date: 'hier' });
    expect(empty).toContain('Aucun indice relevé.');
    expect(empty).not.toContain('Indices sur l’ensemble');
  });
});
