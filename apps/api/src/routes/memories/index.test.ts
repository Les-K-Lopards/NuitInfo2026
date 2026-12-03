import { describe, expect, it } from 'vitest';
import { mountWithDeps, postJson, testDeps } from '../../security/testing';
import { createMemoriesRoutes, memoriesRoutes } from './index';

const valid = {
  title: 'Le jardin sur le toit',
  year: 2031,
  text: 'Ma grand-mère a planté le premier potager partagé de notre immeuble.',
  pseudo: 'Lou',
};

function makeApp(limits?: { limit: number; windowMs: number }) {
  return mountWithDeps('/api/memories', createMemoriesRoutes(limits), testDeps());
}

describe('/api/memories', () => {
  it('publie un souvenir puis le liste en vue publique', async () => {
    const app = makeApp();
    const created = await postJson(app, '/api/memories', { ...valid, website: '' });
    expect(created.status).toBe(201);
    expect(await created.json()).toMatchObject({ status: 'published' });
    const res = await app.request('/api/memories');
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    const { memories } = (await res.json()) as { memories: Record<string, unknown>[] };
    expect(memories).toHaveLength(1);
    expect(memories[0]).toMatchObject({ title: valid.title, source: 'web' });
    expect(memories[0]?.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(memories[0]).not.toHaveProperty('status');
  });

  it('répond 200 avec le statut « rejected » et la raison', async () => {
    const res = await postJson(makeApp(), '/api/memories', { ...valid, text: 'Appelez le 06 12 34 56 78 vite' });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ status: 'rejected', message: expect.stringContaining('téléphone') });
  });

  it.each([
    ['pot de miel rempli', { ...valid, website: 'robot' }],
    ['année hors musée', { ...valid, year: 1999 }],
    ['texte trop long', { ...valid, text: 'a'.repeat(700) }],
  ])('refuse en 400 : %s', async (_label, body) => {
    const res = await postJson(makeApp(), '/api/memories', body);
    expect(res.status).toBe(400);
  });

  it('refuse une charge utile géante en 413', async () => {
    const res = await postJson(makeApp(), '/api/memories', { ...valid, text: 'x'.repeat(10_000) });
    expect(res.status).toBe(413);
  });

  it('limite les propositions par IP', async () => {
    const app = makeApp({ limit: 1, windowMs: 60_000 });
    expect((await postJson(app, '/api/memories', valid, 'meme-client')).status).toBe(201);
    expect((await postJson(app, '/api/memories', valid, 'meme-client')).status).toBe(429);
  });

  it('exporte des routes par défaut', () => {
    expect(memoriesRoutes.routes.length).toBeGreaterThan(0);
  });
});
