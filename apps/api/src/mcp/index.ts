import { Hono } from 'hono';
import type { AppDeps, AppEnv } from '../env';

/** Stub du scaffold : le serveur MCP (Streamable HTTP) est monté sur /mcp par createApp(). */
export function createMcpRoutes(_deps: AppDeps): Hono<AppEnv> {
  const routes = new Hono<AppEnv>();
  routes.all('/', (c) =>
    c.json({ error: { code: 'not_implemented', message: 'Serveur MCP en construction.' } }, 501),
  );
  return routes;
}
