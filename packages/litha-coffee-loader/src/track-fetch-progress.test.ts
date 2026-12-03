// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { readContentLength, trackFetchProgress, type FetchProgress } from './track-fetch-progress';

function streamOf(chunks: readonly number[]): ReadableStream<Uint8Array> {
  let index = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      const size = chunks[index];
      index += 1;
      if (size === undefined) {
        controller.close();
      } else {
        controller.enqueue(new Uint8Array(size).fill(65));
      }
    },
  });
}

function responseOf(chunks: readonly number[], contentLength?: string): Response {
  const headers = new Headers({ 'content-type': 'text/plain' });
  if (contentLength !== undefined) {
    headers.set('content-length', contentLength);
  }
  return new Response(streamOf(chunks), { status: 200, statusText: 'OK', headers });
}

describe('readContentLength', () => {
  it.each([
    ['1000', 1000],
    ['0', null],
    ['abc', null],
    [null, null],
  ])('lit %s comme %s', (value, expected) => {
    const headers = new Headers();
    if (value !== null) {
      headers.set('content-length', value);
    }
    expect(readContentLength(headers)).toBe(expected);
  });
});

describe('trackFetchProgress', () => {
  it('rapporte la progression réelle et garde le corps lisible', async () => {
    const reports: FetchProgress[] = [];
    const tracked = trackFetchProgress(responseOf([40, 60], '100'), (progress) => reports.push(progress));
    expect(tracked.status).toBe(200);
    expect(tracked.headers.get('content-type')).toBe('text/plain');
    expect(await tracked.text()).toBe('A'.repeat(100));
    expect(reports).toEqual([
      { loaded: 40, total: 100, percent: 40, done: false },
      { loaded: 100, total: 100, percent: 99, done: false },
      { loaded: 100, total: 100, percent: 100, done: true },
    ]);
  });

  it('reste indéterminé sans Content-Length', async () => {
    const reports: FetchProgress[] = [];
    await trackFetchProgress(responseOf([10]), (progress) => reports.push(progress)).arrayBuffer();
    expect(reports[0]).toEqual({ loaded: 10, total: null, percent: null, done: false });
    expect(reports.at(-1)?.percent).toBe(100);
  });

  it('pilote directement un objet doté de setProgress', async () => {
    const loader = { setProgress: vi.fn() };
    await trackFetchProgress(responseOf([25, 25], '50'), loader).text();
    expect(loader.setProgress.mock.calls).toEqual([[50], [99], [100]]);
  });

  it("n'appelle pas setProgress tant que la taille est inconnue", async () => {
    const loader = { setProgress: vi.fn() };
    await trackFetchProgress(responseOf([5]), loader).text();
    expect(loader.setProgress.mock.calls).toEqual([[100]]);
  });

  it('termine aussitôt une réponse sans corps', () => {
    const response = new Response(null, { status: 204 });
    const onProgress = vi.fn<(progress: FetchProgress) => void>();
    expect(trackFetchProgress(response, onProgress)).toBe(response);
    expect(onProgress).toHaveBeenCalledWith({ loaded: 0, total: null, percent: 100, done: true });
  });

  it('propage l’annulation au flux d’origine', async () => {
    const cancel = vi.fn();
    const source = new ReadableStream<Uint8Array>({ cancel });
    const tracked = trackFetchProgress(new Response(source), vi.fn<(progress: FetchProgress) => void>());
    await tracked.body?.cancel('stop');
    expect(cancel).toHaveBeenCalledWith('stop');
  });
});
