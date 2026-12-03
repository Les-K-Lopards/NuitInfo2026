import { z } from 'zod';
import { MAX_LISTED, memoryInputSchema, type Memory, type MemoryStore } from './types';

export interface UpstashConfig {
  /** Upstash Redis REST URL (https). */
  url: string;
  token: string;
  prefix?: string;
}

export interface UpstashDeps {
  fetch?: typeof fetch;
  now?: () => number;
  timeoutMs?: number;
}

const MAX_PUBLISHED_KEPT = 200;

const memoryRecordSchema = memoryInputSchema.extend({
  id: z.string(),
  status: z.enum(['pending', 'published', 'rejected']),
  createdAt: z.number(),
  source: z.enum(['web', 'mcp']),
  reason: z.string().optional(),
});

const replySchema = z.object({ result: z.unknown().optional(), error: z.string().optional() });

function parseRecord(raw: unknown): Memory | undefined {
  if (typeof raw !== 'string') {
    return undefined;
  }
  try {
    const parsed = memoryRecordSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

/** Store backed by Upstash Redis over its REST API (works on serverless, shared by every instance). */
export function createUpstashStore(config: UpstashConfig, deps: UpstashDeps = {}): MemoryStore {
  const fetchFn = deps.fetch ?? fetch;
  const now = deps.now ?? Date.now;
  const prefix = config.prefix ?? 'mnemosyne';
  const hashKey = `${prefix}:memories`;
  const publishedKey = `${prefix}:published`;

  async function command(...args: (string | number)[]): Promise<unknown> {
    const response = await fetchFn(config.url, {
      method: 'POST',
      headers: { authorization: `Bearer ${config.token}`, 'content-type': 'application/json' },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(deps.timeoutMs ?? 5000),
    });
    const reply = replySchema.safeParse(await response.json().catch(() => null));
    if (!response.ok || !reply.success || reply.data.error !== undefined) {
      throw new Error(`Stockage indisponible (${response.status}).`);
    }
    return reply.data.result;
  }

  async function get(id: string): Promise<Memory | undefined> {
    return parseRecord(await command('HGET', hashKey, id));
  }

  return {
    async list() {
      const ids = z.array(z.string()).catch([]).parse(await command('LRANGE', publishedKey, 0, MAX_LISTED - 1));
      if (ids.length === 0) {
        return [];
      }
      const raws = z.array(z.unknown()).catch([]).parse(await command('HMGET', hashKey, ...ids));
      return raws
        .map(parseRecord)
        .filter((memory): memory is Memory => memory?.status === 'published');
    },
    async propose(input, meta) {
      const memory: Memory = {
        ...input,
        id: globalThis.crypto.randomUUID(),
        status: 'pending',
        createdAt: now(),
        source: meta?.source ?? 'web',
      };
      await command('HSET', hashKey, memory.id, JSON.stringify(memory));
      return { id: memory.id, status: memory.status };
    },
    async setStatus(id, status, reason) {
      const memory = await get(id);
      if (!memory) {
        return;
      }
      const updated: Memory = { ...memory, status, ...(reason === undefined ? {} : { reason }) };
      await command('HSET', hashKey, id, JSON.stringify(updated));
      if (status === 'published') {
        await command('LPUSH', publishedKey, id);
        await command('LTRIM', publishedKey, 0, MAX_PUBLISHED_KEPT - 1);
      }
    },
  };
}
