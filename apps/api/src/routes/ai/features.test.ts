import { describe, expect, it } from 'vitest';
import { createMockLlm, type LlmClient } from '../../llm';
import { BLUFF_FEATURE, bluffOutputSchema, generateBluff, pickInspirations, templateBluff, type Picker } from './bluff';
import { explainExhibit } from './explain';
import { futureMark, resolveExhibits, toFact } from './facts';
import { narrateTour, templateNarration } from './narrate';
import { archiveExhibit, futureExhibit, lookupOf, makeExhibit } from './testing';

const mock = createMockLlm();

/** Fake live client returning a fixed answer (no network). */
function scripted(text: string, json: unknown = {}): LlmClient {
  return {
    mode: 'live',
    completeText: () => Promise.resolve(text),
    completeJson: (opts) => Promise.resolve(opts.schema.parse(json)),
  };
}

const firstPicker: Picker = {
  pick<T>(items: readonly T[]): T {
    const [first] = items;
    if (first === undefined) {
      throw new RangeError('vide');
    }
    return first;
  },
};

describe('facts', () => {
  it('résout les œuvres connues, dans l’ordre, sans doublon', () => {
    const lookup = lookupOf(archiveExhibit, futureExhibit);
    expect(resolveExhibits(['futur-2040', 'inconnue', 'archive-2010', 'futur-2040'], lookup)).toEqual([
      futureExhibit,
      archiveExhibit,
    ]);
  });

  it('ajoute le récit et les sources en mode détaillé, et signale le futur', () => {
    expect(toFact(archiveExhibit).story).toBeUndefined();
    expect(toFact(archiveExhibit, true).sources).toEqual(['Source archive-2010']);
    expect(futureMark('future')).toContain('imaginé');
    expect(futureMark('archive')).toBe('');
  });
});

describe('narrateTour', () => {
  it('raconte la visite à partir des fiches avec le mock, de façon déterministe', async () => {
    const text = await narrateTour(mock, [archiveExhibit, makeExhibit('b'), futureExhibit], 'tous', false);
    expect(text).toContain('Première étape, 2010');
    expect(text).toContain('Étape 2');
    expect(text).toContain('Enfin, 2040 (souvenir du futur imaginé)');
    expect(text).toContain('Résumé de archive-2010.');
    expect(await narrateTour(mock, [archiveExhibit, makeExhibit('b'), futureExhibit], 'tous', false)).toBe(text);
  });

  it.each([
    ['enfants', true, 'Texte facile de archive-2010.'],
    ['experts', false, 'Résumé de archive-2010.'],
  ] as const)('adapte le texte au public %s', async (audience, easyRead, expected) => {
    const text = await narrateTour(mock, [archiveExhibit], audience, easyRead);
    expect(text).toContain(expected);
  });

  it('nettoie la sortie du modèle (pas de HTML)', async () => {
    expect(await narrateTour(scripted('<b>Bienvenue</b> au musée'), [archiveExhibit], 'tous', false)).toBe(
      'Bienvenue au musée',
    );
  });

  it('a un repli si la charge utile est illisible', async () => {
    const text = await mock.completeText({ feature: 'narrate-tour', system: '', messages: [{ role: 'user', content: 'x' }] });
    expect(text).toContain('La visite est prête');
    expect(templateNarration({ audience: 'tous', easyRead: true, exhibits: [toFact(archiveExhibit)] }, 1)).toContain(
      'Merci pour la visite',
    );
  });
});

describe('explainExhibit', () => {
  it.each([
    ['enfant', archiveExhibit, 'Pourquoi c’est important ? Impact de archive-2010.'],
    ['enfant', futureExhibit, 'pas encore arrivé'],
    ['falc', archiveExhibit, 'Année : 2010.'],
    ['falc', futureExhibit, 'Ce souvenir est imaginé.'],
    ['expert', archiveExhibit, 'Sources : Source archive-2010.'],
    ['expert', futureExhibit, 'fiction prospective'],
  ] as const)('niveau %s', async (level, exhibit, expected) => {
    expect(await explainExhibit(mock, exhibit, level)).toContain(expected);
  });

  it('a un repli si la charge utile est illisible', async () => {
    const text = await mock.completeText({ feature: 'explain', system: '', messages: [{ role: 'user', content: '{}' }] });
    expect(text).toContain('cartel');
  });
});

describe('bluff', () => {
  it('tire des inspirations distinctes', () => {
    const all = [archiveExhibit, futureExhibit, makeExhibit('c'), makeExhibit('d')];
    expect(pickInspirations(all, firstPicker)).toEqual(all.slice(0, 3));
    expect(pickInspirations([archiveExhibit], firstPicker)).toEqual([archiveExhibit]);
  });

  it.each(['facile', 'moyen', 'difficile'] as const)('produit une carte valide en %s avec le mock', async (difficulty) => {
    const card = await generateBluff(mock, [archiveExhibit, futureExhibit], difficulty);
    expect(card.id).toMatch(/^ia-[0-9a-z]+$/);
    expect(card.year).toBeGreaterThanOrEqual(2006);
    expect(card.year).toBeLessThanOrEqual(2046);
    expect(card.debunk).toContain('Bluff');
    expect([archiveExhibit.id, futureExhibit.id]).toContain(card.relatedExhibitId);
  });

  it('couvre tous les gabarits et borne les années et longueurs', () => {
    const facts = [toFact(makeExhibit('long', { title: 'T'.repeat(120), year: 2006, summary: 'S'.repeat(500) }))];
    for (const difficulty of ['facile', 'moyen', 'difficile'] as const) {
      for (const seed of [0, 1]) {
        const out = templateBluff(difficulty, facts, seed);
        expect(out.title.length).toBeLessThanOrEqual(80);
        expect(out.claim.length).toBeLessThanOrEqual(280);
        expect(out.debunk.length).toBeLessThanOrEqual(400);
        expect(out.year).toBeGreaterThanOrEqual(2006);
      }
    }
    expect(templateBluff('moyen', [toFact(makeExhibit('court', { title: 'Court' }))], 2).title).toContain('Court');
  });

  it('ignore une œuvre liée inventée par le modèle et nettoie le texte', async () => {
    const llm = scripted('', {
      title: '<i>Titre</i>',
      year: 2030,
      claim: 'Une affirmation fausse et inoffensive.',
      debunk: 'Bluff : rien de tout cela.',
      relatedExhibitId: 'oeuvre-inventee',
    });
    const card = await generateBluff(llm, [archiveExhibit], 'moyen');
    expect(card.title).toBe('Titre');
    expect(card.relatedExhibitId).toBeUndefined();
  });

  it('lève une erreur si le mock ne peut pas lire la charge utile', async () => {
    const call = mock.completeJson({
      feature: BLUFF_FEATURE,
      system: '',
      messages: [{ role: 'user', content: 'x' }],
      schema: bluffOutputSchema,
    });
    await expect(call).rejects.toMatchObject({ code: 'llm_invalid_output' });
  });
});
