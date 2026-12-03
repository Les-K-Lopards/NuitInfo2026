import { serveStdio } from '@modelcontextprotocol/server/stdio';

import { createDefaultDeps } from '../app';
import type { McpLogger } from './deps';
import { parseWriteTokens, verifyBearer } from './security/auth';
import { createServer } from './server';
import { createMcpDeps, stderrLogger } from './wiring';

/**
 * Local stdio mode, same factory and tools as /mcp (entry point: stdioMain.ts, see docs/mcp/README.md).
 * Read-only unless MCP_STDIO_TOKEN holds one of MCP_WRITE_TOKENS. stdout carries the protocol:
 * every log goes to stderr.
 */
export function startStdio(
  source: Readonly<Record<string, string | undefined>>,
  serve: typeof serveStdio = serveStdio,
  log: McpLogger = stderrLogger,
): ReturnType<typeof serveStdio> {
  const appDeps = createDefaultDeps(source);
  const deps = createMcpDeps(appDeps, log);
  const token = source.MCP_STDIO_TOKEN?.trim();
  const bearer = verifyBearer(token ? `Bearer ${token}` : undefined, parseWriteTokens(appDeps.env.MCP_WRITE_TOKENS));
  const authInfo = bearer.kind === 'valid' ? bearer.authInfo : undefined;
  const handle = serve(({ era }) => createServer(deps, { era, authInfo }));
  deps.log('stdio_ready', { write: authInfo !== undefined });
  return handle;
}
