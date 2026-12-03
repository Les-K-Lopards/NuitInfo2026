import { turnResponseSchema } from '@mnemosyne/core/detective';
import { describe, expect, it } from 'vitest';
import { createApp, createDefaultDeps } from '../../app';
import { DETECTIVE_MAX_BODY_BYTES } from './index';

const signals = { msToFirstKey: 2000, msTotal: 9000, keystrokes: 30, backspaces: 2, pastes: 0, pastedChars: 0, tabSwitches: 0, assistiveTech: false };

function post(body: string, ip = '203.0.113.7') {
  return createApp(createDefaultDeps({})).request('/api/detective/turn', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
    body,
  });
}

describe('POST /api/detective/turn', () => {
  it('renvoie une réplique validée par le contrat', async () => {
    const res = await post(JSON.stringify({ turns: [{ question: 'Une odeur ?', answer: 'du café froid', signals }] }));
    expect(res.status).toBe(200);
    const body = turnResponseSchema.parse(await res.json());
    expect(body).toMatchObject({ done: false, source: 'offline' });
    expect(body.reply.length).toBeGreaterThan(0);
  });

  it.each([
    ['JSON invalide', '{', 'json_invalide'],
    ['champ manquant', JSON.stringify({ turns: [{ question: 'q', answer: 'a' }] }), 'requete_invalide'],
  ])('refuse un %s', async (_name, body, code) => {
    const res = await post(body);
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: { code } });
  });

  it('refuse un corps trop volumineux', async () => {
    const res = await post(JSON.stringify({ turns: [], pad: 'x'.repeat(DETECTIVE_MAX_BODY_BYTES) }));
    expect(res.status).toBe(413);
  });
});
