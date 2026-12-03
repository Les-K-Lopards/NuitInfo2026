import { z } from 'zod';
import { auditLog } from './audit';
import { resolveLlmConfig } from './client';
import { registerMock } from './mock';
import type { LlmClient, LlmEnv } from './types';

export const PROBE_FEATURE = 'probe';

let probeCount = 0;

const probeSchema = z.object({ ok: z.literal(true) });

registerMock(PROBE_FEATURE, () => ({ ok: true }));

export interface LlmConfigReport {
  /** `live` only when a key is present, the provider is not `mock` and the URL is https. */
  mode: 'live' | 'mock';
  /** Why the mock is used, in plain words (never contains a secret). */
  reason: string;
  host?: string;
  model?: string;
}

function hostOf(url: string): string | undefined {
  try {
    return new URL(url).host;
  } catch {
    return undefined;
  }
}

function mockReason(env: LlmEnv): string {
  if (env.LLM_PROVIDER?.trim().toLowerCase() === 'mock') {
    return 'LLM_PROVIDER vaut mock.';
  }
  if (!env.LLM_API_KEY?.trim()) {
    return 'LLM_API_KEY est absente.';
  }
  return 'LLM_BASE_URL doit commencer par https://.';
}

/** Describes the effective configuration without ever exposing the key. */
export function describeLlmConfig(env: LlmEnv): LlmConfigReport {
  const config = resolveLlmConfig(env);
  if (!config) {
    return { mode: 'mock', reason: mockReason(env) };
  }
  return { mode: 'live', reason: 'Clé et URL https présentes.', host: hostOf(config.baseUrl), model: config.model };
}

export interface ProbeReport {
  mode: 'live' | 'mock';
  ok: boolean;
  /** `live` when the provider really answered; `fallback` when the gateway silently used the mock. */
  outcome: 'live' | 'mock' | 'fallback' | 'error';
  latencyMs: number;
}

/** One tiny call (about 20 tokens) proving the key, the URL and the model work. No visitor text is involved. */
export async function probeLlm(llm: LlmClient, now: () => number = Date.now): Promise<ProbeReport> {
  const start = now();
  probeCount += 1;
  try {
    await llm.completeJson({
      feature: PROBE_FEATURE,
      system: 'Réponds uniquement par un objet JSON.',
      messages: [{ role: 'user', content: `Test ${probeCount} : réponds {"ok": true}.` }],
      schema: probeSchema,
      maxTokens: 20,
    });
  } catch {
    return { mode: llm.mode, ok: false, outcome: 'error', latencyMs: now() - start };
  }
  const last = auditLog.recent(1)[0];
  const outcome = last?.feature === PROBE_FEATURE && last.outcome === 'fallback' ? 'fallback' : llm.mode;
  return { mode: llm.mode, ok: outcome === llm.mode, outcome, latencyMs: now() - start };
}
