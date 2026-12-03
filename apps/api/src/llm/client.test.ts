import { describe, expect, it } from 'vitest';
import { DEFAULT_BASE_URL, DEFAULT_MODEL } from './client';
import { createLlm, resolveLlmConfig } from './index';
import { fakeFetch, noSleep } from './testing';

const key = ['cle', 'factice'].join('-');

describe('resolveLlmConfig', () => {
  it.each([
    ['sans variable', {}],
    ['clé vide', { LLM_API_KEY: '   ' }],
    ['fournisseur mock', { LLM_PROVIDER: ' Mock ', LLM_API_KEY: key }],
    ['URL non https', { LLM_API_KEY: key, LLM_BASE_URL: 'ftp://llm.example.test' }],
  ])('choisit le mock : %s', (_label, env) => {
    expect(resolveLlmConfig(env)).toBeNull();
  });

  it('applique les valeurs par défaut', () => {
    expect(resolveLlmConfig({ LLM_PROVIDER: 'openai', LLM_API_KEY: key, LLM_MODEL: '' })).toEqual({
      baseUrl: DEFAULT_BASE_URL,
      apiKey: key,
      model: DEFAULT_MODEL,
    });
  });

  it('nettoie l’URL et garde le modèle choisi', () => {
    expect(
      resolveLlmConfig({ LLM_API_KEY: key, LLM_BASE_URL: 'https://llm.example.test/v1//', LLM_MODEL: 'modele' }),
    ).toEqual({ baseUrl: 'https://llm.example.test/v1', apiKey: key, model: 'modele' });
  });
});

describe('createLlm', () => {
  it('renvoie le mock sans clé', () => {
    expect(createLlm({}).mode).toBe('mock');
  });

  it('renvoie le client live avec une clé', async () => {
    const fetchMock = fakeFetch({ content: 'En direct.' });
    const llm = createLlm({ LLM_API_KEY: key }, { fetch: fetchMock, sleep: noSleep });
    expect(llm.mode).toBe('live');
    const text = await llm.completeText({ feature: 'f', system: 's', messages: [{ role: 'user', content: 'm' }] });
    expect(text).toBe('En direct.');
  });
});
