import { describe, expect, it, vi } from 'vitest';
import { localTurn, requestTurn, TURN_ENDPOINT } from './api';
import { argusCopy, DEFAULT_ARGUS_COPY } from './copy';
import { reportFilename } from './download';

const signals = { msToFirstKey: 2000, msTotal: 9000, keystrokes: 30, backspaces: 2, pastes: 0, pastedChars: 0, tabSwitches: 0, assistiveTech: false };
const turns = [{ question: 'Q ?', answer: 'du café', signals }];

const jsonResponse = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }));

describe('requestTurn', () => {
  it('envoie tout l’interrogatoire et renvoie la réponse validée du serveur', async () => {
    const served = { ...localTurn(turns), reply: 'Réplique du serveur.', source: 'llm' as const };
    const fetchMock = vi.fn<typeof fetch>(() => jsonResponse(served));
    expect(await requestTurn(turns, fetchMock)).toEqual(served);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe(TURN_ENDPOINT);
    expect(JSON.parse(String(init?.body))).toEqual({ turns });
  });

  it.each([
    ['erreur HTTP', () => jsonResponse({ error: { code: 'x', message: 'y' } }, 429)],
    ['réponse hors contrat', () => jsonResponse({ reply: 42 })],
    ['réseau coupé', () => Promise.reject(new TypeError('fetch failed'))],
  ])('se replie sur le moteur local : %s', async (_name, impl) => {
    const res = await requestTurn(turns, vi.fn<typeof fetch>(impl));
    expect(res.source).toBe('offline');
    expect(res.reply.length).toBeGreaterThan(0);
  });
});

describe('délai maximal', () => {
  it('abandonne un serveur muet et rejoue le moteur localement', async () => {
    const hanging = vi.fn<typeof fetch>(
      (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('délai', 'TimeoutError')));
        }),
    );
    const res = await requestTurn(turns, hanging, 10);
    expect(res.source).toBe('offline');
  });
});

describe('textes et fichiers', () => {
  it('fournit tous les textes par défaut', () => {
    expect(argusCopy()).toEqual(DEFAULT_ARGUS_COPY);
  });

  it('nomme le procès-verbal avec la date', () => {
    expect(reportFilename(new Date('2026-12-04T03:00:00Z'))).toBe('argus-pv-2026-12-04.md');
  });
});

describe('surcharge des textes par argus.json', () => {
  it('garde les textes par défaut pour les clés vides ou absentes', async () => {
    vi.resetModules();
    vi.doMock('@mnemosyne/content', () => ({ getCopy: () => ({ title: 'Argus 2046', intro: '  ' }) }));
    const { argusCopy: overridden } = await import('./copy');
    expect(overridden()).toEqual({ ...DEFAULT_ARGUS_COPY, title: 'Argus 2046' });
    vi.doUnmock('@mnemosyne/content');
  });
});
