import { Hono } from 'hono';
import { z } from 'zod';
import type { AppEnv } from '../../env';
import { limitBody, parseJsonBody, rateLimit } from '../../security/http';
import { memoryInputSchema, submitMemory, type Memory } from '../../store';

export const MEMORIES_RATE_LIMIT = { limit: 5, windowMs: 10 * 60_000 };
const MAX_MEMORY_BODY = 4 * 1024;

/** Public view of a published memory (no moderation detail, ISO date). */
export interface PublicMemory {
  id: string;
  title: string;
  year: number;
  text: string;
  pseudo: string;
  createdAt: string;
  source: Memory['source'];
}

export function toPublic(memory: Memory): PublicMemory {
  return {
    id: memory.id,
    title: memory.title,
    year: memory.year,
    text: memory.text,
    pseudo: memory.pseudo,
    createdAt: new Date(memory.createdAt).toISOString(),
    source: memory.source,
  };
}

/** Honeypot: a hidden field that humans leave empty. */
const proposalSchema = memoryInputSchema.extend({
  website: z.string().max(0).optional(),
});

/** Routes `/api/memories`: published guestbook entries and moderated proposals. */
export function createMemoriesRoutes(limits = MEMORIES_RATE_LIMIT): Hono<AppEnv> {
  const routes = new Hono<AppEnv>();

  routes.get('/', async (c) => {
    const memories = await c.get('deps').store.list();
    c.header('Cache-Control', 'no-store');
    return c.json({ memories: memories.map(toPublic) });
  });

  routes.post('/', rateLimit(limits), limitBody(MAX_MEMORY_BODY), async (c) => {
    const body = await parseJsonBody(c, proposalSchema);
    if (!body.ok) {
      return body.response;
    }
    const { title, year, text, pseudo } = body.data;
    const result = await submitMemory(c.get('deps'), { title, year, text, pseudo }, 'web');
    return c.json(result, result.status === 'rejected' ? 200 : 201);
  });

  return routes;
}

export const memoriesRoutes = createMemoriesRoutes();
