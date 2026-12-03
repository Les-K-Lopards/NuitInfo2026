import type { ZodType } from 'zod';

export type LlmMode = 'live' | 'mock';

export interface LlmMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface CompleteTextOptions {
  /** Feature name, used for mocks, cache keys and the audit log (e.g. `explain`). */
  feature: string;
  system: string;
  messages: LlmMessage[];
  maxTokens?: number;
}

export interface CompleteJsonOptions<T> extends CompleteTextOptions {
  schema: ZodType<T>;
}

export interface LlmClient {
  mode: LlmMode;
  completeJson<T>(opts: CompleteJsonOptions<T>): Promise<T>;
  completeText(opts: CompleteTextOptions): Promise<string>;
  /** Optional native streaming (live client); use `streamText(llm, opts)` to stream with any client. */
  streamText?(opts: CompleteTextOptions): AsyncIterable<string>;
}

/** Subset of the server environment read by the gateway (structurally compatible with `Env`). */
export interface LlmEnv {
  LLM_PROVIDER?: string;
  LLM_BASE_URL?: string;
  LLM_API_KEY?: string;
  LLM_MODEL?: string;
}

/** What a mock handler receives: the request plus a deterministic seed derived from it. */
export interface MockRequest {
  feature: string;
  system: string;
  messages: LlmMessage[];
  /** `json` for `completeJson`, `text` for `completeText`. */
  kind: 'json' | 'text';
  /** Stable 32-bit hash of the request: same request, same seed. */
  seed: number;
}

/** Returns a string (text) or a value validated against the schema (json). */
export type MockHandler = (request: MockRequest) => unknown;

export type LlmErrorCode = 'llm_unavailable' | 'llm_invalid_output' | 'llm_no_mock';

export class LlmError extends Error {
  readonly code: LlmErrorCode;

  constructor(code: LlmErrorCode, message: string) {
    super(message);
    this.name = 'LlmError';
    this.code = code;
  }
}
