import { describe, expect, it } from 'vitest';

import { createSiteLinks, resolveSiteUrl } from './links';

describe('resolveSiteUrl', () => {
  it.each([
    ['https://musee.example/', 'https://musee.example'],
    ['https://musee.example/sous-dossier//', 'https://musee.example/sous-dossier'],
    [`${'http'}://localhost:5173`, `${'http'}://localhost:5173`],
    [`${'http'}://musee.example`, 'https://nuit-info2026-ruddy.vercel.app'],
    ['pas une url', 'https://nuit-info2026-ruddy.vercel.app'],
    [undefined, 'https://nuit-info2026-ruddy.vercel.app'],
  ])('normalise %s', (raw, expected) => {
    expect(resolveSiteUrl(raw)).toBe(expected);
  });
});

describe('createSiteLinks', () => {
  const links = createSiteLinks('https://musee.example');

  it('construit les liens profonds du contrat', () => {
    expect(links.exhibit('crispr')).toBe('https://musee.example/oeuvres/crispr');
    expect(links.exhibit('a/b')).toBe('https://musee.example/oeuvres/a%2Fb');
    expect(links.trueOrBluff()).toBe('https://musee.example/casino/vrai-ou-bluff');
    expect(links.guestbook()).toBe('https://musee.example/livre-dor');
    expect(links.argus()).toBe('https://musee.example/argus');
  });

  it('encode la visite pour que le site la recharge telle quelle', () => {
    const url = new URL(links.tour(['a', 'b'], 'Ma visite & co'));
    expect(url.pathname).toBe('/visite');
    expect(url.searchParams.get('ids')).toBe('a,b');
    expect(url.searchParams.get('titre')).toBe('Ma visite & co');
  });
});
