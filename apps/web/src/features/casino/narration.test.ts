import { describe, expect, it, vi } from 'vitest';
import { exhibits } from '@mnemosyne/content';
import type { Tour, VisitorProfile } from '@mnemosyne/core/museum';
import { NARRATION_ENDPOINT, narrateTour, templateNarration } from './narration';

const ids = exhibits.map((e) => e.id);
const tour: Tour = { id: 't', title: 'Visite', description: '', exhibitIds: ids, durationMinutes: 8, audience: 'tous' };
const profile: VisitorProfile = {
  interests: {},
  visited: [],
  audience: 'tous',
  needs: { easyRead: false, audio: false, reducedMotion: false },
};

function respond(body: unknown, ok = true): typeof fetch {
  return vi.fn(async () => ({ ok, json: async () => body }) as Response);
}

describe('templateNarration', () => {
  it('raconte les étapes dans l’ordre', () => {
    const text = templateNarration(tour, exhibits);
    expect(text).toContain('Les jeux sont faits');
    expect(text).toContain(`1. ${exhibits[0].title}`);
    expect(text).toContain('8 minutes');
  });

  it('gère une visite vide ou des identifiants inconnus', () => {
    expect(templateNarration({ exhibitIds: ['inconnu'], durationMinutes: 4 }, exhibits)).toContain('aucune œuvre');
  });
});

describe('narrateTour', () => {
  it('renvoie le texte de l’IA, validé et nettoyé', async () => {
    const fetchImpl = respond({ text: '  Il était une fois…  ' });
    await expect(narrateTour(tour, profile, exhibits, fetchImpl)).resolves.toEqual({
      text: 'Il était une fois…',
      source: 'ia',
    });
    expect(fetchImpl).toHaveBeenCalledWith(NARRATION_ENDPOINT, expect.objectContaining({ method: 'POST' }));
  });

  it.each([
    ['erreur HTTP', respond({ text: 'ok' }, false)],
    ['réponse sans texte', respond({ texte: 'ok' })],
    ['texte vide', respond({ text: '   ' })],
    ['réponse non objet', respond('ok')],
    ['réseau coupé', vi.fn(async () => Promise.reject(new Error('hors ligne')))],
  ])('se rabat sur le gabarit en cas de %s', async (_label, fetchImpl) => {
    const narration = await narrateTour(tour, profile, exhibits, fetchImpl as typeof fetch);
    expect(narration).toEqual({ text: templateNarration(tour, exhibits), source: 'gabarit' });
  });
});
