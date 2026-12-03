import { z } from 'zod';

export type MemoryStatus = 'pending' | 'published' | 'rejected';
export type MemorySource = 'web' | 'mcp';

/** Visitor input, shared by `POST /api/memories` and the MCP tool. */
export const memoryInputSchema = z.object({
  title: z.string().trim().min(3).max(80),
  year: z.number().int().min(2006).max(2046),
  text: z.string().trim().min(10).max(600),
  pseudo: z
    .string()
    .trim()
    .min(2)
    .max(30)
    .regex(/^[\p{L}\p{N} _.'-]+$/u, 'Pseudo : lettres, chiffres, espaces, tirets et points seulement.'),
});

export type MemoryInput = z.infer<typeof memoryInputSchema>;

export interface Memory extends MemoryInput {
  id: string;
  status: MemoryStatus;
  /** Epoch milliseconds. */
  createdAt: number;
  source: MemorySource;
  /** Moderation reason (rejections), in French. */
  reason?: string;
}

export interface MemoryStore {
  /** Published memories, newest first (bounded). */
  list(): Promise<Memory[]>;
  /** Saves a proposal as `pending`. Use `submitMemory` to run the full moderation pipeline. */
  propose(input: MemoryInput, meta?: { source?: MemorySource }): Promise<{ id: string; status: MemoryStatus }>;
  /** Moderation outcome. */
  setStatus(id: string, status: MemoryStatus, reason?: string): Promise<void>;
}

export const MAX_LISTED = 100;
