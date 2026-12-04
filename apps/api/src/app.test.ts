import { HTTPException } from 'hono/http-exception';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, createDefaultDeps } from './app';

const makeApp = () => createApp(createDefaultDeps({}));

describe('createApp', () => {
  it('répond à /api/health', async () => {
    const res = await makeApp().request('/api/health');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, version: '0.1.0', llm: 'mock' });
  });

  it.each(['/api/inconnu', '/api/ai/rien', '/api/detective/rien', '/api/memories/rien'])(
    '%s renvoie une erreur JSON 404',
    async (path) => {
      const res = await makeApp().request(path);
      expect(res.status).toBe(404);
      expect(await res.json()).toEqual({
        error: { code: 'not_found', message: 'Ressource introuvable.' },
      });
    },
  );

  it('monte le serveur MCP sur /mcp', async () => {
    const res = await makeApp().request('/mcp', { method: 'POST' });
    expect(res.status).not.toBe(404);
  });

  it('expose les dépendances aux routes', async () => {
    const app = makeApp();
    app.get('/deps', (c) => c.text(c.get('deps').llm.mode));
    expect(await (await app.request('/deps')).text()).toBe('mock');
  });

  it.each([
    [new HTTPException(403, { message: 'Interdit' }), 403, 'http_error', 'Interdit'],
    [new HTTPException(400), 400, 'http_error', 'Requête refusée.'],
    [new Error('boum'), 500, 'internal_error', 'Erreur interne du serveur.'],
  ])('transforme les erreurs en JSON (%s)', async (error, status, code, message) => {
    const app = makeApp();
    app.get('/boom', () => {
      throw error;
    });
    const res = await app.request('/boom');
    expect(res.status).toBe(status);
    expect(await res.json()).toEqual({ error: { code, message } });
  });
});

describe('createDefaultDeps', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('garde le livre d’or en mémoire sans Upstash', async () => {
    const fetchSpy = vi.fn<typeof fetch>();
    vi.stubGlobal('fetch', fetchSpy);
    expect(await createDefaultDeps({}).store.list()).toEqual([]);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('partage le livre d’or via Upstash quand les deux variables existent', async () => {
    const fetchSpy = vi.fn<typeof fetch>(async () => Response.json({ result: [] }));
    vi.stubGlobal('fetch', fetchSpy);
    const deps = createDefaultDeps({
      UPSTASH_REDIS_REST_URL: 'https://upstash.example.test',
      UPSTASH_REDIS_REST_TOKEN: 'test-token',
    });
    expect(await deps.store.list()).toEqual([]);
    expect(fetchSpy.mock.calls[0]?.[0]).toBe('https://upstash.example.test');
  });
});
