import type { Hono } from 'hono';

import type { AppDeps } from '../env';
import { resolveSiteUrl } from './links';
import { createMcpHttpApp, hostList } from './routes';
import { parseWriteTokens } from './security/auth';
import { createMcpDeps, REQUEST_LIMIT } from './wiring';

/**
 * Serveur MCP de Mnémosyne, monté sur /mcp par createApp() (Streamable HTTP, SDK MCP v2).
 * Lecture publique ; écriture (propose_future_memory) avec jeton Bearer et confirmation. Voir docs/mcp/README.md.
 */
export function createMcpRoutes(deps: AppDeps): Hono {
  const { env } = deps;
  const siteUrl = resolveSiteUrl(env.PUBLIC_SITE_URL);
  return createMcpHttpApp(createMcpDeps(deps), {
    allowedHosts: hostList(env.ALLOWED_HOSTS, siteUrl),
    allowedOrigins: hostList(env.ALLOWED_ORIGINS, siteUrl),
    writeTokens: parseWriteTokens(env.MCP_WRITE_TOKENS),
    requestLimit: REQUEST_LIMIT,
  });
}
