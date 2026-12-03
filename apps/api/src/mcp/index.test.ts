import { describe, expect, it } from 'vitest';
import { createDefaultDeps } from '../app';
import { createMcpRoutes } from './index';

describe('createMcpRoutes (stub)', () => {
  it('répond 501 tant que le serveur MCP n’est pas branché', async () => {
    const res = await createMcpRoutes(createDefaultDeps({})).request('/', { method: 'POST' });
    expect(res.status).toBe(501);
  });
});
