import { describe, expect, it, vi } from 'vitest';
import {
  createMemoryStore,
  createStore,
  createUpstashStore,
  memoryInputSchema,
  type MemoryInput,
  type StoreEnv,
} from './index';

const input: MemoryInput = {
  title: 'Premier souvenir',
  year: 2030,
  text: 'Un souvenir lumineux du futur.',
  pseudo: 'Lou',
};

describe('memoryInputSchema', () => {
  it.each([
    [{ ...input, year: 2005 }, false],
    [{ ...input, pseudo: 'Lou<script>' }, false],
    [{ ...input, text: '  court  ' }, false],
    [{ ...input, pseudo: "Zoé d'Arc-2" }, true],
  ])('%j → %s', (value, ok) => {
    expect(memoryInputSchema.safeParse(value).success).toBe(ok);
  });
});

describe('createMemoryStore', () => {
  it('garde les propositions en attente, puis liste les publiées, les plus récentes d’abord', async () => {
    let now = 0;
    const store = createMemoryStore(() => (now += 1));
    const first = await store.propose(input);
    const second = await store.propose({ ...input, title: 'Second souvenir' }, { source: 'mcp' });
    const third = await store.propose(input);
    expect(first.status).toBe('pending');
    expect(await store.list()).toEqual([]);
    await store.setStatus(first.id, 'published');
    await store.setStatus(second.id, 'published');
    await store.setStatus(third.id, 'rejected', 'Raison');
    await store.setStatus('inconnu', 'published');
    const listed = await store.list();
    expect(listed.map((memory) => memory.title)).toEqual(['Second souvenir', 'Premier souvenir']);
    expect(listed[0]?.source).toBe('mcp');
    expect(listed[1]?.source).toBe('web');
  });

  it('borne le nombre de souvenirs conservés', async () => {
    const store = createMemoryStore(() => 0);
    const first = await store.propose(input);
    for (let i = 0; i < 1000; i += 1) {
      await store.propose(input);
    }
    await store.setStatus(first.id, 'published');
    expect(await store.list()).toEqual([]);
  });
});

/** Minimal Upstash REST fake: HSET/HGET/HMGET/LPUSH/LRANGE/LTRIM in memory. */
function fakeUpstash() {
  const hash = new Map<string, string>();
  let list: string[] = [];
  const handle = (args: (string | number)[]): unknown => {
    const [cmd, , ...rest] = args.map(String);
    switch (cmd) {
      case 'HSET':
        hash.set(rest[0] ?? '', rest[1] ?? '');
        return 1;
      case 'HGET':
        return hash.get(rest[0] ?? '') ?? null;
      case 'HMGET':
        return rest.map((id) => hash.get(id) ?? null);
      case 'LPUSH':
        list = [rest[0] ?? '', ...list];
        return list.length;
      case 'LRANGE':
        return list.slice(Number(rest[0]), Number(rest[1]) + 1);
      default:
        return 'OK';
    }
  };
  const fetchMock = vi.fn<typeof fetch>((_url, init) => {
    const args = JSON.parse(String(init?.body)) as (string | number)[];
    return Promise.resolve(new Response(JSON.stringify({ result: handle(args) }), { status: 200 }));
  });
  return { fetchMock, hash };
}

const token = ['jeton', 'factice'].join('-');
const url = 'https://redis.example.test';

describe('createUpstashStore', () => {
  it('stocke, modère et liste via l’API REST', async () => {
    const { fetchMock, hash } = fakeUpstash();
    const store = createUpstashStore({ url, token }, { fetch: fetchMock, now: () => 42 });
    expect(await store.list()).toEqual([]);
    const { id } = await store.propose(input);
    const other = await store.propose(input, { source: 'mcp' });
    await store.setStatus(id, 'published');
    await store.setStatus(other.id, 'rejected', 'Hors sujet');
    await store.setStatus('inconnu', 'published');
    hash.set('corrompu', '{pas du json');
    const listed = await store.list();
    expect(listed).toHaveLength(1);
    expect(listed[0]).toMatchObject({ id, status: 'published', createdAt: 42 });
    expect(new Headers(fetchMock.mock.calls[0]?.[1]?.headers).get('authorization')).toBe(`Bearer ${token}`);
  });

  it.each([
    ['statut HTTP', new Response('{}', { status: 500 })],
    ['erreur Redis', new Response(JSON.stringify({ error: 'ERR' }), { status: 200 })],
    ['réponse illisible', new Response('nope', { status: 200 })],
  ])('signale une panne (%s)', async (_label, response) => {
    const store = createUpstashStore({ url, token, prefix: 'test' }, { fetch: () => Promise.resolve(response) });
    await expect(store.propose(input)).rejects.toThrow('Stockage indisponible');
  });

  it('ignore des résultats de forme inattendue', async () => {
    const reply = (result: unknown) => new Response(JSON.stringify({ result }), { status: 200 });
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(reply('pas une liste'))
      .mockResolvedValueOnce(reply(['a']))
      .mockResolvedValueOnce(reply('pas une liste'))
      .mockResolvedValueOnce(reply(['a']))
      .mockResolvedValueOnce(reply([42]));
    const store = createUpstashStore({ url, token }, { fetch: fetchMock });
    expect(await store.list()).toEqual([]);
    expect(await store.list()).toEqual([]);
    expect(await store.list()).toEqual([]);
  });
});

describe('createStore', () => {
  it.each<StoreEnv>([
    {},
    { UPSTASH_REDIS_REST_URL: url },
    { UPSTASH_REDIS_REST_URL: 'ftp://redis.example.test', UPSTASH_REDIS_REST_TOKEN: token },
  ])('choisit le stockage en mémoire sans configuration complète (%j)', async (env) => {
    const store = createStore(env);
    expect(await store.list()).toEqual([]);
  });

  it('choisit Upstash quand les deux variables existent', async () => {
    const { fetchMock } = fakeUpstash();
    const store = createStore({ UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token }, { fetch: fetchMock });
    await store.propose(input);
    expect(fetchMock).toHaveBeenCalled();
  });
});
