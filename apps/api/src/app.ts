import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { API_VERSION, parseEnv, type AppDeps, type AppEnv } from './env';
import { createLlm } from './llm';
import { createMcpRoutes } from './mcp';
import { aiRoutes } from './routes/ai';
import { detectiveRoutes } from './routes/detective';
import { memoriesRoutes } from './routes/memories';
import { createMemoryStore } from './store';

export function createDefaultDeps(source: Readonly<Record<string, string | undefined>>): AppDeps {
  const env = parseEnv(source);
  return { env, llm: createLlm(env), store: createMemoryStore() };
}

function errorBody(code: string, message: string) {
  return { error: { code, message } };
}

/** Fabrique unique de l'API : /api/* et /mcp (adaptateurs Node et serverless). */
export function createApp(deps: AppDeps): Hono<AppEnv> {
  const app = new Hono<AppEnv>();

  app.use('*', async (c, next) => {
    c.set('deps', deps);
    await next();
  });

  app.get('/api/health', (c) => c.json({ ok: true, version: API_VERSION, llm: deps.llm.mode }));
  app.route('/api/ai', aiRoutes);
  app.route('/api/detective', detectiveRoutes);
  app.route('/api/memories', memoriesRoutes);
  app.route('/mcp', createMcpRoutes(deps));

  app.notFound((c) => c.json(errorBody('not_found', 'Ressource introuvable.'), 404));
  app.onError((err, c) => {
    if (err instanceof HTTPException) {
      return c.json(errorBody('http_error', err.message || 'Requête refusée.'), err.status);
    }
    return c.json(errorBody('internal_error', 'Erreur interne du serveur.'), 500);
  });

  return app;
}
