import { createMemoryStore } from './memory';
import type { MemoryStore } from './types';
import { createUpstashStore, type UpstashDeps } from './upstash';

export { MODERATION_FEATURE, submitMemory, type SubmitResult } from './guestbook';
export { createMemoryStore } from './memory';
export { createUpstashStore, type UpstashConfig } from './upstash';
export {
  MAX_LISTED,
  memoryInputSchema,
  type Memory,
  type MemoryInput,
  type MemorySource,
  type MemoryStatus,
  type MemoryStore,
} from './types';

export interface StoreEnv {
  UPSTASH_REDIS_REST_URL?: string;
  UPSTASH_REDIS_REST_TOKEN?: string;
}

/** Upstash Redis when both variables exist (shared across serverless instances), memory otherwise. */
export function createStore(env: StoreEnv, deps?: UpstashDeps): MemoryStore {
  const url = env.UPSTASH_REDIS_REST_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN;
  return url?.startsWith('https://') && token ? createUpstashStore({ url, token }, deps) : createMemoryStore();
}
