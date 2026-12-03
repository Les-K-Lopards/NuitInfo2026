import { z } from 'zod';
import { LlmError, type CompleteTextOptions, type LlmClient } from './types';

const WORDS_PER_CHUNK = 6;

const deltaSchema = z.object({
  choices: z.array(z.object({ delta: z.object({ content: z.string().nullish() }) })).min(1),
});

/** Splits a finished text into small word groups (deterministic), to stream a mock or cached answer. */
export function* chunkText(text: string, wordsPerChunk = WORDS_PER_CHUNK): Generator<string> {
  const words = text.split(' ');
  for (let start = 0; start < words.length; start += wordsPerChunk) {
    const end = start + wordsPerChunk;
    yield words.slice(start, end).join(' ') + (end < words.length ? ' ' : '');
  }
}

/** Text deltas of one `data:` line of an OpenAI-compatible event stream (empty when there is none). */
export function deltaOf(line: string): string {
  if (!line.startsWith('data:')) {
    return '';
  }
  const payload = line.slice('data:'.length).trim();
  if (payload === '' || payload === '[DONE]') {
    return '';
  }
  try {
    const parsed = deltaSchema.safeParse(JSON.parse(payload));
    return parsed.success ? (parsed.data.choices[0]?.delta.content ?? '') : '';
  } catch {
    return '';
  }
}

/** Reads an OpenAI-compatible `text/event-stream` body and yields the text deltas. */
export async function* readEventStream(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const decoder = new TextDecoder();
  const reader = body.getReader();
  let buffer = '';
  let next = await reader.read();
  while (!next.done) {
    buffer += decoder.decode(next.value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      const delta = deltaOf(line.trim());
      if (delta !== '') {
        yield delta;
      }
    }
    next = await reader.read();
  }
  const last = deltaOf(buffer.trim());
  if (last !== '') {
    yield last;
  }
}

/** Streams a text answer: native streaming when the client offers it, otherwise the full answer in chunks. */
export async function* streamText(llm: LlmClient, opts: CompleteTextOptions): AsyncGenerator<string> {
  if (llm.streamText) {
    yield* llm.streamText(opts);
    return;
  }
  yield* chunkText(await llm.completeText(opts));
}

export function streamFailure(): LlmError {
  return new LlmError('llm_unavailable', 'Le flux du service d’IA s’est interrompu.');
}
