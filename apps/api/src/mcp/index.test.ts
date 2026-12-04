import { describe, expect, it } from 'vitest';

import { createApp, createDefaultDeps } from '../app';
import { hostedRequest } from './test/fixtures';

const LIST_TOOLS = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' });

function listTools(url: string, headers: Record<string, string> = {}): Request {
  return hostedRequest(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      ...headers,
    },
    body: LIST_TOOLS,
  });
}

describe('createMcpRoutes, monté sur /mcp par createApp()', () => {
  it('sert les tools du musée en Streamable HTTP', async () => {
    const app = createApp(createDefaultDeps({}));
    const response = await app.fetch(listTools('https://localhost/mcp'));
    expect(response.status).toBe(200);
    const body = await response.text();
    for (const name of [
      'search_exhibits',
      'get_exhibit',
      'plan_guided_tour',
      'play_true_or_bluff',
      'propose_future_memory',
    ]) {
      expect(body).toContain(name);
    }
  });

  it('accepte l’hôte du site public configuré et refuse les autres', async () => {
    const app = createApp(
      createDefaultDeps({
        PUBLIC_SITE_URL: 'https://musee.example',
        ALLOWED_HOSTS: 'api.example.org',
      }),
    );
    expect((await app.fetch(listTools('https://musee.example/mcp'))).status).toBe(200);
    expect((await app.fetch(listTools('https://api.example.org/mcp'))).status).toBe(200);
    expect((await app.fetch(listTools('https://ailleurs.example/mcp'))).status).toBe(403);
  });

  it('accepte les hôtes du déploiement Vercel sans configuration', async () => {
    const app = createApp(
      createDefaultDeps({
        VERCEL_URL: 'musee-abc.vercel.app',
        VERCEL_PROJECT_PRODUCTION_URL: 'musee.vercel.app',
      }),
    );
    expect((await app.fetch(listTools('https://musee.vercel.app/mcp'))).status).toBe(200);
    expect((await app.fetch(listTools('https://musee-abc.vercel.app/mcp'))).status).toBe(200);
  });

  it('refuse un jeton qui ne fait pas partie de MCP_WRITE_TOKENS', async () => {
    const deps = createDefaultDeps({ MCP_WRITE_TOKENS: `jury=${'j'.repeat(20)}` });
    const response = await createApp(deps).fetch(
      listTools('https://localhost/mcp', { authorization: `Bearer ${'k'.repeat(20)}` }),
    );
    expect(response.status).toBe(401);
  });
});
