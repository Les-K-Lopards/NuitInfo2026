/** Deep links into the museum site (orchestration/CONTRACTS.md §6). */

const FALLBACK_SITE_URL = 'https://mnemosyne.vercel.app';

function trimTrailingSlashes(path: string): string {
  let end = path.length;
  while (end > 0 && path[end - 1] === '/') end -= 1;
  return path.slice(0, end);
}

/** Normalises `PUBLIC_SITE_URL`: https only (localhost excepted for development), no trailing slash. */
export function resolveSiteUrl(raw: string | undefined): string {
  if (!raw) return FALLBACK_SITE_URL;
  try {
    const url = new URL(raw);
    const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
    if (url.protocol !== 'https:' && !local) return FALLBACK_SITE_URL;
    return `${url.origin}${trimTrailingSlashes(url.pathname)}`;
  } catch {
    return FALLBACK_SITE_URL;
  }
}

export interface SiteLinks {
  exhibit(id: string): string;
  tour(ids: readonly string[], title: string): string;
  trueOrBluff(): string;
  guestbook(): string;
  argus(): string;
}

export function createSiteLinks(siteUrl: string): SiteLinks {
  const at = (path: string): string => `${siteUrl}${path}`;
  return {
    exhibit: (id) => at(`/oeuvres/${encodeURIComponent(id)}`),
    tour: (ids, title) => {
      const query = new URLSearchParams({ ids: ids.join(','), titre: title });
      return at(`/visite?${query.toString()}`);
    },
    trueOrBluff: () => at('/casino/vrai-ou-bluff'),
    guestbook: () => at('/livre-dor'),
    argus: () => at('/argus'),
  };
}
