import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { apiError, clientIp, limitBody, parseJsonBody, rateLimit } from './http';

const schema = z.object({ name: z.string().min(1), level: z.enum(['enfant', 'expert']) });

function echoApp(maxBytes?: number) {
  const app = new Hono();
  app.post('/echo', limitBody(maxBytes), async (c) => {
    const body = await parseJsonBody(c, schema);
    return body.ok ? c.json(body.data) : body.response;
  });
  app.get('/ip', (c) => c.text(clientIp(c)));
  app.get('/boom', (c) => apiError(c, 418, 'theiere', 'Je suis une théière.'));
  return app;
}

function post(app: Hono, body: string, headers: Record<string, string> = {}) {
  return app.request('/echo', { method: 'POST', body, headers: { 'content-type': 'application/json', ...headers } });
}

describe('apiError', () => {
  it('suit le format du contrat', async () => {
    const res = await echoApp().request('/boom');
    expect(res.status).toBe(418);
    expect(await res.json()).toEqual({ error: { code: 'theiere', message: 'Je suis une théière.' } });
  });
});

describe('parseJsonBody et limitBody', () => {
  it('accepte un corps valide', async () => {
    const res = await post(echoApp(), JSON.stringify({ name: 'Ada', level: 'expert' }));
    expect(await res.json()).toEqual({ name: 'Ada', level: 'expert' });
  });

  it.each([
    ['JSON cassé', '{"name":', 'json_invalide'],
    ['champ invalide', JSON.stringify({ name: '', level: 'pirate' }), 'requete_invalide'],
    ['racine invalide', '[]', 'requete_invalide'],
  ])('refuse un %s en 400', async (_label, body, code) => {
    const res = await post(echoApp(), body);
    expect(res.status).toBe(400);
    const json = (await res.json()) as { error: { code: string; message: string } };
    expect(json.error.code).toBe(code);
    expect(json.error.message).not.toContain('pirate');
  });

  it('refuse une charge trop grande en 413', async () => {
    const res = await post(echoApp(32), JSON.stringify({ name: 'x'.repeat(200), level: 'expert' }));
    expect(res.status).toBe(413);
    expect(await res.json()).toMatchObject({ error: { code: 'charge_trop_grande' } });
  });
});

describe('clientIp', () => {
  it.each([
    [{ 'x-forwarded-for': '203.0.113.7, 10.0.0.1' }, '203.0.113.7'],
    [{ 'x-real-ip': ' 198.51.100.2 ' }, '198.51.100.2'],
    [{ 'x-forwarded-for': ' ' }, 'inconnu'],
    [{}, 'inconnu'],
  ])('%j → %s', async (headers, expected) => {
    const res = await echoApp().request('/ip', { headers });
    expect(await res.text()).toBe(expected);
  });
});

describe('rateLimit', () => {
  function limitedApp(maxKeys?: number) {
    let now = 0;
    const app = new Hono();
    app.use('*', rateLimit({ limit: 2, windowMs: 1000, now: () => now, maxKeys }));
    app.get('/', (c) => c.text('ok'));
    const hit = (ip: string) => app.request('/', { headers: { 'x-forwarded-for': ip } });
    return { hit, advance: (ms: number) => (now += ms) };
  }

  it('bloque au-delà de la limite puis rouvre à la fenêtre suivante', async () => {
    const { hit, advance } = limitedApp();
    expect((await hit('visiteur-a')).headers.get('RateLimit-Remaining')).toBe('1');
    expect((await hit('visiteur-a')).status).toBe(200);
    const blocked = await hit('visiteur-a');
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('Retry-After')).toBe('1');
    expect(await blocked.json()).toMatchObject({ error: { code: 'trop_de_requetes' } });
    expect((await hit('visiteur-b')).status).toBe(200);
    advance(1000);
    expect((await hit('visiteur-a')).status).toBe(200);
  });

  it('borne la mémoire en oubliant les plus anciennes adresses', async () => {
    const { hit } = limitedApp(2);
    await hit('a');
    await hit('a');
    await hit('b');
    await hit('c');
    expect((await hit('a')).status).toBe(200);
  });
});
