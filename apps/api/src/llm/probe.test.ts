import { describe, expect, it } from 'vitest';
import { createLlm } from './client';
import { createMockLlm } from './mock';
import { describeLlmConfig, probeLlm } from './probe';
import { fakeFetch, noSleep } from './testing';
import { LlmError, type LlmClient } from './types';

const key = ['cle', 'factice'].join('-');

describe('describeLlmConfig', () => {
  it.each([
    ['sans clé', {}, 'LLM_API_KEY est absente'],
    ['fournisseur mock', { LLM_PROVIDER: 'mock', LLM_API_KEY: key }, 'LLM_PROVIDER vaut mock'],
    ['URL non https', { LLM_API_KEY: key, LLM_BASE_URL: 'ftp://llm.example.test' }, 'https://'],
  ])('explique le mock : %s', (_label, env, reason) => {
    const report = describeLlmConfig(env);
    expect(report.mode).toBe('mock');
    expect(report.reason).toContain(reason);
  });

  it('décrit le mode live sans jamais citer la clé', () => {
    const report = describeLlmConfig({ LLM_API_KEY: key, LLM_BASE_URL: 'https://llm.example.test/v1', LLM_MODEL: 'm1' });
    expect(report).toMatchObject({ mode: 'live', host: 'llm.example.test', model: 'm1' });
    expect(JSON.stringify(report)).not.toContain(key);
  });
});

describe('probeLlm', () => {
  it('réussit avec le mock', async () => {
    expect(await probeLlm(createMockLlm())).toMatchObject({ mode: 'mock', ok: true, outcome: 'mock' });
  });

  it('réussit avec un fournisseur simulé et ne passe pas par le cache au second appel', async () => {
    const fetchMock = fakeFetch({ content: '{"ok": true}' });
    const llm = createLlm({ LLM_API_KEY: key }, { fetch: fetchMock, sleep: noSleep });
    expect(await probeLlm(llm)).toMatchObject({ mode: 'live', ok: true, outcome: 'live' });
    expect(await probeLlm(llm)).toMatchObject({ ok: true, outcome: 'live' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('signale le repli silencieux sur le mock quand le fournisseur est en panne', async () => {
    const llm = createLlm({ LLM_API_KEY: key }, { fetch: fakeFetch({ status: 500 }), sleep: noSleep });
    expect(await probeLlm(llm)).toMatchObject({ mode: 'live', ok: false, outcome: 'fallback' });
  });

  it('signale une erreur sans la propager', async () => {
    const failing: LlmClient = {
      mode: 'live',
      completeText: () => Promise.reject(new LlmError('llm_unavailable', 'panne')),
      completeJson: () => Promise.reject(new LlmError('llm_unavailable', 'panne')),
    };
    expect(await probeLlm(failing)).toMatchObject({ ok: false, outcome: 'error' });
  });
});
