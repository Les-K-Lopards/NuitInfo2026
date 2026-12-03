import { afterEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { registerMock, unregisterMock } from './mock';
import { clampMaxTokens, createOpenAiLlm, DEFAULT_MAX_TOKENS, MAX_TOKENS_CAP, type OpenAiDeps } from './openai';
import { fakeFetch, noSleep, sentBody, type FakeReply } from './testing';

const FEATURE = 'test-live';
const fakeKey = ['cle', 'factice'].join('-');
const config = { baseUrl: 'https://llm.example.test/v1', apiKey: fakeKey, model: 'modele-test' };
const base = { feature: FEATURE, system: 'Tu es Mnémosyne.', messages: [{ role: 'user' as const, content: 'Bonjour' }] };
const schema = z.object({ text: z.string() });

function live(first: FakeReply, rest: FakeReply[] = [], deps: OpenAiDeps = {}) {
  const fetchMock = fakeFetch(first, ...rest);
  return { fetchMock, llm: createOpenAiLlm(config, { fetch: fetchMock, sleep: noSleep, ...deps }) };
}

afterEach(() => {
  unregisterMock(FEATURE);
});

describe('clampMaxTokens', () => {
  it.each([
    [undefined, DEFAULT_MAX_TOKENS],
    [Number.NaN, DEFAULT_MAX_TOKENS],
    [5, 16],
    [300.7, 300],
    [99_999, MAX_TOKENS_CAP],
  ])('%s → %s', (input, expected) => {
    expect(clampMaxTokens(input)).toBe(expected);
  });
});

describe('client OpenAI-compatible', () => {
  it('envoie une requête bornée et authentifiée, puis met la réponse en cache', async () => {
    const { fetchMock, llm } = live({ content: '  Bonjour visiteur.  ', tokens: 12 });
    expect(llm.mode).toBe('live');
    expect(await llm.completeText({ ...base, maxTokens: 50_000 })).toBe('Bonjour visiteur.');
    expect(await llm.completeText({ ...base, maxTokens: 50_000 })).toBe('Bonjour visiteur.');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('https://llm.example.test/v1/chat/completions');
    expect(new Headers(init?.headers).get('authorization')).toBe(`Bearer ${fakeKey}`);
    const body = sentBody(fetchMock, 0);
    expect(body).toMatchObject({ model: 'modele-test', max_tokens: MAX_TOKENS_CAP });
    expect(body.messages).toEqual([{ role: 'system', content: base.system }, ...base.messages]);
    expect(body.response_format).toBeUndefined();
  });

  it.each<[string, FakeReply]>([
    ['erreur réseau', { networkError: true }],
    ['429', { status: 429 }],
    ['503', { status: 503 }],
  ])('réessaie une fois après %s', async (_label, failure) => {
    const { fetchMock, llm } = live(failure, [{ content: 'Deuxième essai.' }]);
    expect(await llm.completeText(base)).toBe('Deuxième essai.');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('attend avant de réessayer avec la temporisation par défaut', async () => {
    const fetchMock = fakeFetch({ status: 502 }, { content: 'Après une pause.' });
    const llm = createOpenAiLlm(config, { fetch: fetchMock });
    expect(await llm.completeText(base)).toBe('Après une pause.');
  });

  it.each<[string, FakeReply, number]>([
    ['deux échecs transitoires', { status: 500 }, 2],
    ['un refus définitif', { status: 401 }, 1],
    ['une réponse illisible', { body: { choices: [] } }, 1],
    ['une réponse vide', { content: '   ' }, 1],
    ['un contenu nul', { body: { choices: [{ message: { content: null } }] } }, 1],
  ])('replie sur le mock texte après %s', async (_label, failure, calls) => {
    const { fetchMock, llm } = live(failure);
    expect(await llm.completeText(base)).toContain('Mnémosyne');
    expect(fetchMock).toHaveBeenCalledTimes(calls);
  });

  it('demande du JSON, valide et met en cache', async () => {
    const { fetchMock, llm } = live({ content: '{"text":"Salut"}' });
    expect(await llm.completeJson({ ...base, schema })).toEqual({ text: 'Salut' });
    expect(await llm.completeJson({ ...base, schema })).toEqual({ text: 'Salut' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = sentBody(fetchMock, 0);
    expect(body.response_format).toEqual({ type: 'json_object' });
    expect(JSON.stringify(body.messages)).toContain('Schéma JSON attendu');
  });

  it('tente une réparation quand la sortie ne respecte pas le schéma', async () => {
    const { fetchMock, llm } = live({ content: '{"texte":"oups"}' }, [{ content: '{"text":"Réparé"}' }]);
    expect(await llm.completeJson({ ...base, schema })).toEqual({ text: 'Réparé' });
    const repairMessages = sentBody(fetchMock, 1).messages as { role: string; content: string }[];
    expect(repairMessages.at(-2)).toEqual({ role: 'assistant', content: '{"texte":"oups"}' });
    expect(repairMessages.at(-1)?.content).toContain('invalide');
    expect(await llm.completeJson({ ...base, schema })).toEqual({ text: 'Réparé' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('replie sur le mock JSON si la réparation échoue, sinon lève une LlmError', async () => {
    const { llm } = live({ content: 'pas du json' });
    await expect(llm.completeJson({ ...base, schema })).rejects.toMatchObject({ code: 'llm_invalid_output' });
    registerMock(FEATURE, () => ({ text: 'Hors ligne' }));
    expect(await llm.completeJson({ ...base, schema })).toEqual({ text: 'Hors ligne' });
  });

  it('transforme une panne en LlmError llm_unavailable sans mock', async () => {
    const { llm } = live({ networkError: true });
    await expect(llm.completeJson({ ...base, schema })).rejects.toMatchObject({ code: 'llm_unavailable' });
  });

  it('ignore une entrée de cache devenue invalide pour un autre schéma', async () => {
    const { fetchMock, llm } = live({ content: '{"text":"Salut"}' }, [{ content: '{"text":"Salut","n":1}' }]);
    await llm.completeJson({ ...base, schema });
    const strict = z.object({ text: z.string(), n: z.number() });
    expect(await llm.completeJson({ ...base, schema: strict })).toEqual({ text: 'Salut', n: 1 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('bascule sur le mock une fois le budget de tokens épuisé', async () => {
    const { fetchMock, llm } = live({ content: 'Réponse', tokens: 80 }, [], { tokenBudget: 50 });
    expect(await llm.completeText(base)).toBe('Réponse');
    expect(await llm.completeText({ ...base, messages: [{ role: 'user', content: 'Autre' }] })).toContain('Mnémosyne');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('compte max_tokens quand le fournisseur ne renvoie pas l’usage', async () => {
    const { fetchMock, llm } = live({ content: 'Réponse' }, [], { tokenBudget: DEFAULT_MAX_TOKENS });
    await llm.completeText(base);
    await llm.completeText({ ...base, messages: [{ role: 'user', content: 'Autre' }] });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
