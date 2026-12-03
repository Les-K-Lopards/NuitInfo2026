import { auditLog } from './audit';
import { createMockLlm } from './mock';
import { createOpenAiLlm, type OpenAiConfig, type OpenAiDeps } from './openai';
import type { LlmClient, LlmEnv } from './types';

export const DEFAULT_BASE_URL = 'https://api.openai.com/v1';
export const DEFAULT_MODEL = 'gpt-4o-mini';

function withoutTrailingSlashes(url: string): string {
  let end = url.length;
  while (end > 0 && url[end - 1] === '/') {
    end -= 1;
  }
  return url.slice(0, end);
}

function nonEmpty(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed === '' ? undefined : trimmed;
}

/** Live configuration, or `null` when the mock must be used (provider `mock`, no key, non-https URL). */
export function resolveLlmConfig(env: LlmEnv): OpenAiConfig | null {
  const apiKey = nonEmpty(env.LLM_API_KEY);
  if (nonEmpty(env.LLM_PROVIDER)?.toLowerCase() === 'mock' || apiKey === undefined) {
    return null;
  }
  const baseUrl = withoutTrailingSlashes(nonEmpty(env.LLM_BASE_URL) ?? DEFAULT_BASE_URL);
  if (!baseUrl.startsWith('https://')) {
    return null;
  }
  return { baseUrl, apiKey, model: nonEmpty(env.LLM_MODEL) ?? DEFAULT_MODEL };
}

/** The LLM gateway: live OpenAI-compatible client, or the deterministic mock (`LLM_PROVIDER=mock` or no key). */
export function createLlm(env: LlmEnv, deps: OpenAiDeps = {}): LlmClient {
  const config = resolveLlmConfig(env);
  const audit = deps.audit ?? auditLog.record;
  return config ? createOpenAiLlm(config, { ...deps, audit }) : createMockLlm(audit);
}
