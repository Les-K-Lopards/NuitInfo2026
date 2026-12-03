export type MemoryStatus = 'pending' | 'published' | 'rejected';

export interface MemoryInput {
  title: string;
  year: number;
  text: string;
  pseudo: string;
}

export interface Memory extends MemoryInput {
  id: string;
  status: MemoryStatus;
  createdAt: number;
}

export interface MemoryStore {
  list(): Promise<Memory[]>;
  propose(input: MemoryInput): Promise<{ id: string; status: MemoryStatus }>;
}

/** Stockage en mémoire : seuls les souvenirs publiés sont listés. */
export function createMemoryStore(now: () => number = Date.now): MemoryStore {
  const memories: Memory[] = [];
  return {
    list: () => Promise.resolve(memories.filter((memory) => memory.status === 'published')),
    propose: (input) => {
      const memory: Memory = { ...input, id: globalThis.crypto.randomUUID(), status: 'pending', createdAt: now() };
      memories.push(memory);
      return Promise.resolve({ id: memory.id, status: memory.status });
    },
  };
}
