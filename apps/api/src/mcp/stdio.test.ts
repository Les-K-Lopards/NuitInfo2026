import { McpServer } from '@modelcontextprotocol/server';
import type { serveStdio } from '@modelcontextprotocol/server/stdio';
import { describe, expect, it, vi } from 'vitest';

import { startStdio } from './stdio';
import { JURY_TOKEN } from './test/fixtures';

type Factory = Parameters<typeof serveStdio>[0];

function fakeServe() {
  const factories: Factory[] = [];
  const serve = vi.fn((factory: Factory) => {
    factories.push(factory);
    return { close: () => Promise.resolve() } as unknown as ReturnType<typeof serveStdio>;
  });
  return { serve, factories };
}

describe('startStdio', () => {
  it.each([
    ['en lecture seule sans jeton', {}, false],
    ['en écriture avec un jeton connu', { MCP_WRITE_TOKENS: `jury=${JURY_TOKEN}`, MCP_STDIO_TOKEN: JURY_TOKEN }, true],
    ['en lecture seule avec un jeton inconnu', { MCP_WRITE_TOKENS: `jury=${JURY_TOKEN}`, MCP_STDIO_TOKEN: 'x'.repeat(20) }, false],
  ])('démarre %s', async (_label, env, write) => {
    const { serve, factories } = fakeServe();
    const events: Array<[string, unknown]> = [];
    startStdio(env, serve, (event, data) => events.push([event, data]));
    expect(events).toEqual([['stdio_ready', { write }]]);
    const server = await factories[0]?.({ era: 'legacy' });
    expect(server).toBeInstanceOf(McpServer);
  });
});
