import { z } from 'zod';
import type { AuditSink } from './audit';
import { TtlCache } from './cache';
import { sha256 } from './hash';
import { repairInstruction, validateJson, withJsonInstructions } from './json';
import { hasMock, mockJson, mockText } from './mock';
import { chunkText, readEventStream, streamFailure } from './stream';
import {
  LlmError,
  type CompleteJsonOptions,
  type CompleteTextOptions,
  type LlmClient,
  type LlmMessage,
} from './types';

export const DEFAULT_MAX_TOKENS = 500;
export const MAX_TOKENS_CAP = 1200;
export const REQUEST_TIMEOUT_MS = 20_000;
export const DEFAULT_TOKEN_BUDGET = 300_000;
const RETRY_DELAY_MS = 400;
const MAX_ECHOED_ANSWER = 4000;

export interface OpenAiConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface OpenAiDeps {
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  timeoutMs?: number;
  /** Total tokens this instance may spend; past it, every call falls back to the mock. */
  tokenBudget?: number;
  cache?: TtlCache<string>;
  /** Receives the outcome of every call (no content), e.g. `auditLog.record`. */
  audit?: AuditSink;
}

const completionSchema = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string().nullable() }) })).min(1),
  usage: z.object({ total_tokens: z.number().nonnegative() }).optional(),
});

/** Transient failure (network, timeout, 429, 5xx): worth one more try. */
class TransientError extends Error {}

export function clampMaxTokens(requested: number | undefined): number {
  if (requested === undefined || !Number.isFinite(requested)) {
    return DEFAULT_MAX_TOKENS;
  }
  return Math.min(MAX_TOKENS_CAP, Math.max(16, Math.floor(requested)));
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function toLlmError(error: unknown): LlmError {
  return error instanceof LlmError
    ? error
    : new LlmError('llm_unavailable', "Le service d'IA ne répond pas pour le moment.");
}

interface ChatRequest {
  system: string;
  messages: LlmMessage[];
  maxTokens: number;
  json: boolean;
}

export function createOpenAiLlm(config: OpenAiConfig, deps: OpenAiDeps = {}): LlmClient {
  const fetchFn = deps.fetch ?? fetch;
  const sleep = deps.sleep ?? defaultSleep;
  const timeoutMs = deps.timeoutMs ?? REQUEST_TIMEOUT_MS;
  const tokenBudget = deps.tokenBudget ?? DEFAULT_TOKEN_BUDGET;
  const cache = deps.cache ?? new TtlCache<string>({ maxEntries: 200, ttlMs: 30 * 60_000 });
  const audit: AuditSink = deps.audit ?? (() => undefined);
  let tokensUsed = 0;

  function callApi(request: ChatRequest, extra: Record<string, unknown>): Promise<Response> {
    return fetchFn(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${config.apiKey}` },
      body: JSON.stringify({
        model: config.model,
        messages: [{ role: 'system', content: request.system }, ...request.messages],
        max_tokens: request.maxTokens,
        temperature: request.json ? 0.2 : 0.7,
        ...extra,
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  }

  async function postOnce(request: ChatRequest): Promise<string> {
    let response: Response;
    try {
      response = await callApi(request, request.json ? { response_format: { type: 'json_object' } } : {});
    } catch {
      throw new TransientError('network');
    }
    if (response.status === 429 || response.status >= 500) {
      throw new TransientError(`http ${response.status}`);
    }
    if (!response.ok) {
      throw new LlmError('llm_unavailable', "Le fournisseur d'IA a refusé la requête.");
    }
    const parsed = completionSchema.safeParse(await response.json().catch(() => null));
    if (!parsed.success) {
      throw new LlmError('llm_unavailable', "La réponse du fournisseur d'IA est illisible.");
    }
    tokensUsed += parsed.data.usage?.total_tokens ?? request.maxTokens;
    return parsed.data.choices.at(0)?.message.content ?? '';
  }

  async function post(request: ChatRequest): Promise<string> {
    if (tokensUsed >= tokenBudget) {
      throw new LlmError('llm_unavailable', "Le budget d'IA de cette instance est épuisé.");
    }
    try {
      return await postOnce(request);
    } catch (error) {
      if (!(error instanceof TransientError)) {
        throw error;
      }
    }
    await sleep(RETRY_DELAY_MS);
    try {
      return await postOnce(request);
    } catch (error) {
      throw toLlmError(error);
    }
  }

  function cacheKey(kind: string, request: ChatRequest): string {
    return sha256(JSON.stringify([config.model, kind, request.system, request.messages, request.maxTokens]));
  }

  async function liveText(opts: CompleteTextOptions): Promise<string> {
    const request: ChatRequest = {
      system: opts.system,
      messages: opts.messages,
      maxTokens: clampMaxTokens(opts.maxTokens),
      json: false,
    };
    const key = cacheKey('text', request);
    const cached = cache.get(key);
    if (cached !== undefined) {
      audit(opts.feature, 'cache');
      return cached;
    }
    const text = (await post(request)).trim();
    if (text === '') {
      throw new LlmError('llm_invalid_output', "Le service d'IA a renvoyé une réponse vide.");
    }
    cache.set(key, text);
    audit(opts.feature, 'live');
    return text;
  }

  async function liveJson<T>(opts: CompleteJsonOptions<T>): Promise<T> {
    const request: ChatRequest = {
      system: withJsonInstructions(opts.system, opts.schema),
      messages: opts.messages,
      maxTokens: clampMaxTokens(opts.maxTokens),
      json: true,
    };
    const key = cacheKey('json', request);
    const cached = cache.get(key);
    if (cached !== undefined) {
      const fromCache = validateJson(cached, opts.schema);
      if (fromCache.ok) {
        audit(opts.feature, 'cache');
        return fromCache.data;
      }
    }
    const raw = await post(request);
    const first = validateJson(raw, opts.schema);
    if (first.ok) {
      cache.set(key, raw);
      audit(opts.feature, 'live');
      return first.data;
    }
    const repairedRaw = await post({
      ...request,
      messages: [
        ...opts.messages,
        { role: 'assistant', content: raw.slice(0, MAX_ECHOED_ANSWER) },
        { role: 'user', content: repairInstruction(first.problem) },
      ],
    });
    const repaired = validateJson(repairedRaw, opts.schema);
    if (!repaired.ok) {
      throw new LlmError('llm_invalid_output', "Le service d'IA a renvoyé une réponse non conforme.");
    }
    cache.set(key, repairedRaw);
    audit(opts.feature, 'repaired');
    return repaired.data;
  }

  async function* liveStream(opts: CompleteTextOptions): AsyncGenerator<string> {
    if (tokensUsed >= tokenBudget) {
      throw new LlmError('llm_unavailable', "Le budget d'IA de cette instance est épuisé.");
    }
    const maxTokens = clampMaxTokens(opts.maxTokens);
    const request: ChatRequest = { system: opts.system, messages: opts.messages, maxTokens, json: false };
    const response = await callApi(request, { stream: true });
    if (!response.ok || !response.body) {
      throw streamFailure();
    }
    tokensUsed += maxTokens;
    yield* readEventStream(response.body);
  }

  return {
    mode: 'live',
    async *streamText(opts) {
      let started = false;
      try {
        for await (const chunk of liveStream(opts)) {
          started = true;
          yield chunk;
        }
      } catch (error) {
        if (started) {
          audit(opts.feature, 'error');
          throw toLlmError(error);
        }
        audit(opts.feature, 'fallback');
        yield* chunkText(mockText(opts));
        return;
      }
      audit(opts.feature, started ? 'live' : 'fallback');
      if (!started) {
        yield* chunkText(mockText(opts));
      }
    },
    async completeText(opts) {
      try {
        return await liveText(opts);
      } catch {
        audit(opts.feature, 'fallback');
        return mockText(opts);
      }
    },
    async completeJson<T>(opts: CompleteJsonOptions<T>) {
      try {
        return await liveJson(opts);
      } catch (error) {
        if (hasMock(opts.feature)) {
          audit(opts.feature, 'fallback');
          return mockJson(opts);
        }
        audit(opts.feature, 'error');
        throw toLlmError(error);
      }
    },
  };
}
