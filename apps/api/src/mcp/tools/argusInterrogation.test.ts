import type { Client } from '@modelcontextprotocol/client';
import { afterEach, describe, expect, it } from 'vitest';

import { connectClient, createTestApp, createTestDeps, SITE, textOf } from '../test/fixtures';
import type { TestContext } from '../test/fixtures';

interface ArgusOutput {
  reply: string;
  done: boolean;
  probabilityAi: number;
  verdict?: { label: string; reasons: string[] };
  playOnSite: string;
}

const AI_LIKE_ANSWER =
  'En tant que modèle de langage, je n’ai pas de souvenirs personnels. Cependant, il est important de noter que ' +
  'les souvenirs d’enfance jouent un rôle essentiel dans la construction de l’identité. En résumé, je ne peux pas répondre.';

let client: Client | undefined;
let context: TestContext;

async function interrogate(transcript: Array<{ question: string; answer: string }>) {
  client ??= await connectClient(createTestApp(context));
  const result = await client.callTool({ name: 'argus_interrogation', arguments: { transcript } });
  return { result, output: result.structuredContent as ArgusOutput };
}

afterEach(async () => {
  await client?.close();
  client = undefined;
});

describe('argus_interrogation', () => {
  it('ouvre l’interrogatoire avec une première question', async () => {
    context = createTestDeps();
    const { output, result } = await interrogate([]);
    expect(output.done).toBe(false);
    expect(output.reply.length).toBeGreaterThan(5);
    expect(output.playOnSite).toBe(`${SITE}/argus`);
    expect(textOf(result)).toContain('Argus :');
  });

  it('finit par démasquer une IA qui répond via MCP, verdict expliqué à l’appui', async () => {
    context = createTestDeps();
    const transcript: Array<{ question: string; answer: string }> = [];
    let output = (await interrogate(transcript)).output;
    let lastText = '';
    while (!output.done && transcript.length < 8) {
      transcript.push({ question: output.reply, answer: AI_LIKE_ANSWER });
      const next = await interrogate(transcript);
      output = next.output;
      lastText = textOf(next.result);
    }
    expect(output.done).toBe(true);
    expect(output.verdict?.label).toBe('ia');
    expect(output.probabilityAi).toBeGreaterThan(0.5);
    expect(lastText).toContain('Verdict : ia');
    expect(lastText).toContain('Limites');
  });

  it('refuse une transcription trop longue', async () => {
    context = createTestDeps();
    const transcript = Array.from({ length: 9 }, () => ({ question: 'Q ?', answer: 'R.' }));
    const { result } = await interrogate(transcript);
    expect(result.isError).toBe(true);
  });

  it('reste poli si le moteur d’Argus tombe en panne', async () => {
    context = createTestDeps({ argus: () => Promise.reject(new Error('panne')) });
    const { result } = await interrogate([]);
    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain('indisponible');
    expect(context.logs.map((entry) => entry.event)).toContain('tool_failed');
  });
});
