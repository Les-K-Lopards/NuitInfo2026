import { describe, expect, it } from 'vitest';
import { createMemoryStore } from './index';

describe('createMemoryStore', () => {
  it('met les propositions en attente sans les publier', async () => {
    const store = createMemoryStore(() => 0);
    const result = await store.propose({ title: 'Premier souvenir', year: 2030, text: 'Bonjour', pseudo: 'Lou' });
    expect(result.status).toBe('pending');
    expect(result.id).toMatch(/^[\da-f-]+$/);
    expect(await store.list()).toEqual([]);
  });
});
