import { afterEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createMockLlm, hasMock, registerMock, unregisterMock } from './mock';
import { LlmError } from './types';

const FEATURE = 'test-mock';
const base = { feature: FEATURE, system: 'Tu es Mnémosyne.', messages: [{ role: 'user' as const, content: 'Bonjour' }] };

afterEach(() => {
  unregisterMock(FEATURE);
});

describe('mock LLM', () => {
  const llm = createMockLlm();

  it('est en mode mock et renvoie un texte générique déterministe sans gestionnaire', async () => {
    expect(llm.mode).toBe('mock');
    const first = await llm.completeText(base);
    expect(first).toContain('Mnémosyne');
    expect(await llm.completeText(base)).toBe(first);
  });

  it('utilise le gestionnaire enregistré, avec une graine stable', async () => {
    const seeds: number[] = [];
    registerMock(FEATURE, (request) => {
      seeds.push(request.seed);
      return request.kind === 'text' ? `texte ${request.messages.length}` : { text: 'json' };
    });
    expect(hasMock(FEATURE)).toBe(true);
    expect(await llm.completeText(base)).toBe('texte 1');
    await llm.completeText(base);
    expect(seeds[0]).toBe(seeds[1]);
    expect(await llm.completeJson({ ...base, schema: z.object({ text: z.string() }) })).toEqual({ text: 'json' });
  });

  it('sérialise une réponse non textuelle en mode texte', async () => {
    registerMock(FEATURE, () => ({ a: 1 }));
    expect(await llm.completeText(base)).toBe('{"a":1}');
  });

  it.each([
    ['llm_no_mock', undefined],
    ['llm_invalid_output', () => ({ text: 42 })],
  ])('rejette en %s', async (code, handler) => {
    if (handler) {
      registerMock(FEATURE, handler);
    }
    const call = llm.completeJson({ ...base, schema: z.object({ text: z.string() }) });
    await expect(call).rejects.toBeInstanceOf(LlmError);
    await expect(call).rejects.toMatchObject({ code });
  });
});
