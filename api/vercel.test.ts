import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createVercelHandler } from './vercel';

describe('adaptateur Vercel', () => {
  let server: Server;
  let origin: string;

  beforeAll(async () => {
    server = createServer(createVercelHandler({}));
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(() => {
    server.close();
  });

  it.each([
    ['/api/health', 200],
    ['/api/inconnu', 404],
  ])('%s répond %s', async (path, status) => {
    const res = await fetch(`${origin}${path}`);
    expect(res.status).toBe(status);
    expect(res.headers.get('content-type')).toContain('application/json');
  });
});
