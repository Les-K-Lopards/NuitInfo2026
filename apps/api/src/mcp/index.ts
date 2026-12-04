import type { Hono } from 'hono';

import { platformHosts, publicSiteUrl, type AppDeps } from '../env';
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
  const siteUrl = resolveSiteUrl(publicSiteUrl(env));
  const deployment = platformHosts(env);
  return createMcpHttpApp(createMcpDeps(deps), {
    allowedHosts: hostList([...env.ALLOWED_HOSTS, ...deployment], siteUrl),
    allowedOrigins: hostList([...env.ALLOWED_ORIGINS, ...deployment], siteUrl),
    writeTokens: parseWriteTokens(env.MCP_WRITE_TOKENS),
    requestLimit: REQUEST_LIMIT,
  });
}
