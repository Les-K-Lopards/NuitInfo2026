import { vi } from 'vitest';

/** One scripted answer of the fake provider: a completion text, an HTTP status, or a network failure. */
export type FakeReply = { content: string; tokens?: number } | { status: number } | { networkError: true } | { body: unknown };

function toResponse(reply: FakeReply): Response {
  if ('networkError' in reply) {
    throw new TypeError('fetch failed');
  }
  if ('status' in reply) {
    return new Response(JSON.stringify({ error: 'fake' }), { status: reply.status });
  }
  if ('body' in reply) {
    return new Response(JSON.stringify(reply.body), { status: 200 });
  }
  return new Response(
    JSON.stringify({
      choices: [{ message: { content: reply.content } }],
      usage: reply.tokens === undefined ? undefined : { total_tokens: reply.tokens },
    }),
    { status: 200 },
  );
}

/** Fake `fetch` replaying the given replies in order (the last one repeats). No network involved. */
export function fakeFetch(first: FakeReply, ...rest: FakeReply[]) {
  const queue = [first, ...rest];
  let current = first;
  return vi.fn<typeof fetch>(() => {
    current = queue.shift() ?? current;
    const reply = current;
    return Promise.resolve().then(() => toResponse(reply));
  });
}

export const noSleep = (): Promise<void> => Promise.resolve();

/** Body sent to the fake provider on call `n` (0-based). */
export function sentBody(fetchMock: ReturnType<typeof fakeFetch>, n: number): Record<string, unknown> {
  const init = fetchMock.mock.calls[n]?.[1];
  return JSON.parse(String(init?.body)) as Record<string, unknown>;
}
