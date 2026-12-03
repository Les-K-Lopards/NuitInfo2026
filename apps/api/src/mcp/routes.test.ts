import { describe, expect, it } from 'vitest';

import { hostList } from './routes';
import {
  createTestApp,
  createTestConfig,
  createTestDeps,
  ENDPOINT,
  hostedRequest,
  OTHER_TOKEN,
} from './test/fixtures';

const LIST_TOOLS = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' });

function post(headers: Record<string, string> = {}, url = ENDPOINT): Request {
  return hostedRequest(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...headers },
    body: LIST_TOOLS,
  });
}

describe('/mcp en HTTP', () => {
  it('refuse un jeton Bearer invalide avec un 401 explicite', async () => {
    const context = createTestDeps();
    const response = await createTestApp(context).fetch(post({ authorization: `Bearer ${OTHER_TOKEN}` }));
    expect(response.status).toBe(401);
    expect(response.headers.get('www-authenticate')).toContain('invalid_token');
    expect(await response.json()).toMatchObject({ error: { code: 'jeton_invalide' } });
    expect(context.logs.map((entry) => entry.event)).toContain('auth_refused');
  });

  it('bloque une page web d’une autre origine (protection DNS rebinding)', async () => {
    const response = await createTestApp(createTestDeps()).fetch(post({ origin: 'https://attaquant.example' }));
    expect(response.status).toBe(403);
  });

  it('bloque un en-tête Host inconnu', async () => {
    const response = await createTestApp(createTestDeps()).fetch(post({}, 'https://attaquant.example/mcp'));
    expect(response.status).toBe(403);
  });

  it('accepte le site du musée comme origine', async () => {
    const response = await createTestApp(createTestDeps()).fetch(post({ origin: 'https://musee.example' }));
    expect(response.status).toBe(200);
  });

  it('limite le débit par adresse IP', async () => {
    const app = createTestApp(createTestDeps(), createTestConfig({ requestLimit: { limit: 1, windowMs: 60_000 } }));
    expect((await app.fetch(post({ 'x-forwarded-for': '203.0.113.7' }))).status).toBe(200);
    const blocked = await app.fetch(post({ 'x-forwarded-for': '203.0.113.7' }));
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('retry-after')).not.toBeNull();
    expect((await app.fetch(post({ 'x-forwarded-for': '198.51.100.2' }))).status).toBe(200);
  });
});

describe('hostList', () => {
  it('garde les noms d’hôte, ajoute le site public et localhost, ignore le vide', () => {
    expect(hostList(['api.example.org', 'https://autre.example:8443/x', ' ', 'https://[mal-formé'], 'https://musee.example')).toEqual([
      'api.example.org',
      'autre.example',
      'musee.example',
      'localhost',
      '127.0.0.1',
      '[::1]',
    ]);
  });
});
