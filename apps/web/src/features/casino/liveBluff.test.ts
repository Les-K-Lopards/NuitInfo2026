import { describe, expect, it, vi } from 'vitest';
import { fetchLiveBluff, LIVE_BLUFF_ENDPOINT, parseBluffCard } from './liveBluff';

const valid = { id: 'q1', title: 'Titre', year: 2015, claim: 'Affirmation', debunk: 'Démenti' };
const known = new Set(['iphone-2007']);

describe('parseBluffCard', () => {
  it('valide une carte, préfixe son identifiant et garde une œuvre liée connue', () => {
    expect(parseBluffCard({ card: { ...valid, relatedExhibitId: 'iphone-2007' } }, known)).toEqual({
      ...valid,
      id: 'ia-q1',
      relatedExhibitId: 'iphone-2007',
    });
  });

  it('écarte une œuvre liée inconnue (lien inventé par l’IA)', () => {
    expect(parseBluffCard({ card: { ...valid, relatedExhibitId: '../admin' } }, known)).not.toHaveProperty(
      'relatedExhibitId',
    );
    expect(parseBluffCard({ card: { ...valid, relatedExhibitId: 'iphone-2007' } })).not.toHaveProperty(
      'relatedExhibitId',
    );
  });

  it.each([
    ['pas un objet', 'texte'],
    ['sans carte', { autre: 1 }],
    ['carte nulle', { card: null }],
    ['titre vide', { card: { ...valid, title: '   ' } }],
    ['année décimale', { card: { ...valid, year: 2015.5 } }],
    ['année hors archives', { card: { ...valid, year: 1789 } }],
    ['année future', { card: { ...valid, year: 2040 } }],
    ['identifiant exotique', { card: { ...valid, id: 'a b<c>' } }],
    ['identifiant trop long', { card: { ...valid, id: 'x'.repeat(65) } }],
    ['champ trop long', { card: { ...valid, claim: 'x'.repeat(1_201) } }],
    ['démenti manquant', { card: { ...valid, debunk: 3 } }],
  ])('refuse une réponse invalide (%s)', (_label, body) => {
    expect(parseBluffCard(body, known)).toBeUndefined();
  });
});

describe('fetchLiveBluff', () => {
  it('demande un bluff à la difficulté voulue, avec délai maximal', async () => {
    const fetchImpl = vi.fn(async () => ({ ok: true, json: async () => ({ card: valid }) }) as Response);
    await expect(fetchLiveBluff('difficile', known, fetchImpl)).resolves.toMatchObject({ id: 'ia-q1' });
    expect(fetchImpl).toHaveBeenCalledWith(
      LIVE_BLUFF_ENDPOINT,
      expect.objectContaining({ body: '{"difficulty":"difficile"}', signal: expect.any(AbortSignal) }),
    );
  });

  it.each([
    ['erreur HTTP', vi.fn(async () => ({ ok: false }) as Response)],
    ['réseau coupé', vi.fn(async () => Promise.reject(new Error('hors ligne')))],
  ])('renvoie undefined en cas de %s', async (_label, fetchImpl) => {
    await expect(fetchLiveBluff('moyen', known, fetchImpl as typeof fetch)).resolves.toBeUndefined();
  });
});
