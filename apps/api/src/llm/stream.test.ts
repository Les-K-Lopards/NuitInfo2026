import { describe, expect, it } from 'vitest';
import { AuditLog } from './audit';
import { createMockLlm } from './mock';
import { createOpenAiLlm } from './openai';
import { chunkText, deltaOf, readEventStream, streamText } from './stream';
import type { LlmClient } from './types';

const base = { feature: 'flux', system: 's', messages: [{ role: 'user' as const, content: 'm' }] };
const encoder = new TextEncoder();

/** SSE body made of the given raw pieces, optionally failing after them. */
function body(pieces: string[], failAfter = false): ReadableStream<Uint8Array> {
  const queue = [...pieces];
  return new ReadableStream({
    pull(controller) {
      const piece = queue.shift();
      if (piece !== undefined) {
        controller.enqueue(encoder.encode(piece));
      } else if (failAfter) {
        controller.error(new Error('coupure'));
      } else {
        controller.close();
      }
    },
  });
}

const delta = (content: string) => `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`;

async function collect(source: AsyncIterable<string>): Promise<string[]> {
  const out: string[] = [];
  for await (const chunk of source) {
    out.push(chunk);
  }
  return out;
}

function liveWith(response: () => Promise<Response>, log = new AuditLog()) {
  const llm = createOpenAiLlm(
    { baseUrl: 'https://llm.example.test', apiKey: ['cle', 'factice'].join('-'), model: 'm' },
    { fetch: () => response(), audit: log.record, tokenBudget: 1000 },
  );
  return { llm, log };
}

describe('chunkText et deltaOf', () => {
  it('découpe en groupes de mots qui reforment le texte', () => {
    const text = 'un deux trois quatre cinq six sept huit';
    const chunks = [...chunkText(text, 3)];
    expect(chunks).toEqual(['un deux trois ', 'quatre cinq six ', 'sept huit']);
    expect(chunks.join('')).toBe(text);
  });

  it.each([
    [delta('Bon'), 'Bon'],
    ['data: [DONE]', ''],
    ['data:', ''],
    [': commentaire', ''],
    ['data: {cassé', ''],
    ['data: {"choices":[]}', ''],
    ['data: {"choices":[{"delta":{}}]}', ''],
  ])('deltaOf(%j) → %j', (line, expected) => {
    expect(deltaOf(line.trim())).toBe(expected);
  });
});

describe('readEventStream', () => {
  it('recolle les lignes coupées entre deux paquets et lit la dernière ligne sans saut', async () => {
    const full = delta('Bonjour') + delta(' musée');
    const cut = full.length - 10;
    const pieces = [full.slice(0, 12), full.slice(12, cut), full.slice(cut), `data: ${JSON.stringify({ choices: [{ delta: { content: '!' } }] })}`];
    expect(await collect(readEventStream(body(pieces)))).toEqual(['Bonjour', ' musée', '!']);
  });
});

describe('streamText', () => {
  it('découpe la réponse complète d’un client sans flux natif (mock)', async () => {
    const chunks = await collect(streamText(createMockLlm(), base));
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.join('')).toBe(await createMockLlm().completeText(base));
  });

  it('diffuse le flux natif du client live', async () => {
    const { llm, log } = liveWith(() => Promise.resolve(new Response(body([delta('A'), delta('B'), 'data: [DONE]\n\n']))));
    expect(await collect(streamText(llm, base))).toEqual(['A', 'B']);
    expect(log.summary()).toEqual({ flux: { live: 1 } });
  });

  it.each<[string, () => Promise<Response>]>([
    ['refus HTTP', () => Promise.resolve(new Response('{}', { status: 500 }))],
    ['panne réseau', () => Promise.reject(new TypeError('offline'))],
    ['flux vide', () => Promise.resolve(new Response(body(['data: [DONE]\n\n'])))],
    ['coupure immédiate', () => Promise.resolve(new Response(body([], true)))],
  ])('replie sur le mock découpé en cas de %s', async (_label, response) => {
    const { llm, log } = liveWith(response);
    expect((await collect(streamText(llm, base))).join('')).toContain('Mnémosyne');
    expect(log.summary()).toEqual({ flux: { fallback: 1 } });
  });

  it('signale une coupure au milieu du flux', async () => {
    const { llm, log } = liveWith(() => Promise.resolve(new Response(body([delta('Début')], true))));
    await expect(collect(streamText(llm, base))).rejects.toMatchObject({ code: 'llm_unavailable' });
    expect(log.summary()).toEqual({ flux: { error: 1 } });
  });

  it('bascule sur le mock quand le budget est épuisé', async () => {
    let calls = 0;
    const { llm } = liveWith(() => {
      calls += 1;
      return Promise.resolve(new Response(body([delta('A')])));
    });
    for (let i = 0; i < 3; i += 1) {
      await collect(streamText(llm, { ...base, maxTokens: 500 }));
    }
    expect(calls).toBe(2);
  });

  it('utilise la méthode native d’un client quelconque', async () => {
    const custom: LlmClient = {
      ...createMockLlm(),
      async *streamText() {
        yield 'natif';
      },
    };
    expect(await collect(streamText(custom, base))).toEqual(['natif']);
  });
});
