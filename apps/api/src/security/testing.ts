import { Hono } from 'hono';
import type { AppDeps, AppEnv } from '../env';
import { createMockLlm } from '../llm';
import { createMemoryStore } from '../store';

/** Test dependencies: mock LLM, in-memory store, mock env. */
export function testDeps(overrides: Partial<AppDeps> = {}): AppDeps {
  return {
    env: { LLM_PROVIDER: 'mock', MCP_WRITE_TOKENS: [], ALLOWED_HOSTS: [], ALLOWED_ORIGINS: [] },
    llm: createMockLlm(),
    store: createMemoryStore(),
    ...overrides,
  };
}

/** Mounts feature routes under `path` with the given dependencies, as `createApp()` does. */
export function mountWithDeps(path: string, routes: Hono<AppEnv>, deps: AppDeps = testDeps()): Hono<AppEnv> {
  const app = new Hono<AppEnv>();
  app.use('*', async (c, next) => {
    c.set('deps', deps);
    await next();
  });
  app.route(path, routes);
  return app;
}

let clientCounter = 0;

/** JSON POST from a fresh client IP (so rate limits do not leak between tests), unless `ip` is given. */
export function postJson(app: Hono<AppEnv>, url: string, body: unknown, ip?: string): Promise<Response> {
  clientCounter += 1;
  return Promise.resolve(
    app.request(url, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'content-type': 'application/json', 'x-forwarded-for': ip ?? `client-${clientCounter}` },
    }),
  );
}
