import { MAX_LISTED, type Memory, type MemoryStore } from './types';

const MAX_KEPT = 1000;

/** In-memory store (per server instance): fine for dev, tests and the demo without Redis. */
export function createMemoryStore(now: () => number = Date.now): MemoryStore {
  const memories = new Map<string, Memory>();

  return {
    list: () =>
      Promise.resolve(
        [...memories.values()]
          .filter((memory) => memory.status === 'published')
          .sort((a, b) => b.createdAt - a.createdAt)
          .slice(0, MAX_LISTED),
      ),
    propose: (input, meta) => {
      const memory: Memory = {
        ...input,
        id: globalThis.crypto.randomUUID(),
        status: 'pending',
        createdAt: now(),
        source: meta?.source ?? 'web',
      };
      memories.set(memory.id, memory);
      for (const oldest of memories.keys()) {
        if (memories.size <= MAX_KEPT) {
          break;
        }
        memories.delete(oldest);
      }
      return Promise.resolve({ id: memory.id, status: memory.status });
    },
    setStatus: (id, status, reason) => {
      const memory = memories.get(id);
      if (memory) {
        memories.set(id, { ...memory, status, ...(reason === undefined ? {} : { reason }) });
      }
      return Promise.resolve();
    },
  };
}
