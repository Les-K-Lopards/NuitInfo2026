import { createMcpHonoApp } from '@modelcontextprotocol/hono';
import { createMcpHandler, localhostAllowedOrigins } from '@modelcontextprotocol/server';
import type { Context, Hono } from 'hono';

import type { McpDeps } from './deps';
import { verifyBearer } from './security/auth';
import type { WriteToken } from './security/auth';
import { apiError, rateLimit } from '../security/http';
import type { RateLimitOptions } from '../security/http';
import { createServer } from './server';

export interface McpHttpConfig {
  /** Hostnames accepted in the `Host` header (DNS rebinding protection). */
  allowedHosts: string[];
  /** Hostnames accepted in the `Origin` header, on top of the localhost defaults. */
  allowedOrigins: string[];
  writeTokens: readonly WriteToken[];
  /** Applied to every request, per client IP (shared limiter of apps/api/src/security/http.ts). */
  requestLimit: Pick<RateLimitOptions, 'limit' | 'windowMs' | 'now'>;
}

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];
/** A tool call carries a few hundred bytes; 64 KiB leaves room without inviting abuse. */
const MAX_REQUEST_BODY_BYTES = 64 * 1024;

function hostnameOf(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  try {
    return new URL(trimmed.includes('://') ? trimmed : `https://${trimmed}`).hostname;
  } catch {
    return undefined;
  }
}

/** Hostnames from `ALLOWED_HOSTS` / `ALLOWED_ORIGINS` entries, plus the public site and localhost. */
export function hostList(entries: readonly string[], siteUrl: string): string[] {
  const names = [...entries, siteUrl].map(hostnameOf).filter((name) => name !== undefined);
  return [...new Set([...names, ...LOCAL_HOSTS])];
}

/**
 * The `/mcp` endpoint: Streamable HTTP through the official SDK, one fresh server per request.
 * In front of it: Host/Origin validation (DNS rebinding), per-address rate limiting and Bearer
 * verification. No token means read-only; a wrong token is refused outright so that
 * a misconfigured client finds out at once.
 */
export function createMcpHttpApp(deps: McpDeps, config: McpHttpConfig): Hono {
  const handler = createMcpHandler(({ era, authInfo }) => createServer(deps, { era, authInfo }), {
    onerror: (error) => deps.log('mcp_error', { message: error.message.slice(0, 200) }),
  });
  const app = createMcpHonoApp({
    host: '0.0.0.0',
    allowedHosts: config.allowedHosts,
    allowedOrigins: [...localhostAllowedOrigins(), ...config.allowedOrigins],
    maxRequestBodySize: MAX_REQUEST_BODY_BYTES,
  });

  app.use('/', rateLimit(config.requestLimit));
  app.all('/', async (c: Context) => {
    const bearer = verifyBearer(c.req.header('authorization'), config.writeTokens);
    if (bearer.kind === 'invalid') {
      deps.log('auth_refused', { scope: 'bearer' });
      c.header('WWW-Authenticate', 'Bearer error="invalid_token"');
      return apiError(c, 401, 'jeton_invalide', 'Jeton Bearer invalide. Retire-le pour un accès en lecture seule.');
    }
    const authInfo = bearer.kind === 'valid' ? bearer.authInfo : undefined;
    return handler.fetch(c.req.raw, { authInfo, parsedBody: c.get('parsedBody') });
  });

  return app;
}
