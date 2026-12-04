import { createHash, randomBytes } from 'node:crypto';

import { bluffs, exhibits, getExhibit, rooms } from '@mnemosyne/content';
import { planTour, searchExhibits } from '@mnemosyne/core/museum';
import { createRng } from '@mnemosyne/core/shared';

import { publicSiteUrl, type AppDeps } from '../env';
import { runTurn } from '../routes/detective/turn';
import { submitMemory } from '../store';
import type { GuestbookPort, McpDeps, McpLogger, MuseumPort } from './deps';
import { createSiteLinks, resolveSiteUrl } from './links';
import { createConfirmationCodec } from './security/confirmation';
import { createRateLimiter } from './security/rateLimit';

/** Proposals per write token: enough for a demo, too few to flood the guestbook. */
export const WRITE_LIMIT = { limit: 5, windowMs: 10 * 60 * 1000 };
/** Requests per client IP on /mcp. */
export const REQUEST_LIMIT = { limit: 120, windowMs: 60 * 1000 };

/** One JSON line per event on stderr (stdout is the protocol channel in stdio mode). Never logs visitor text. */
export const stderrLogger: McpLogger = (event, data) => {
  process.stderr.write(`${JSON.stringify({ at: new Date().toISOString(), scope: 'mcp', event, ...data })}\n`);
};

export const museumFromContent: MuseumPort = {
  exhibits,
  rooms,
  bluffs,
  getExhibit,
  searchExhibits: (query) => searchExhibits(exhibits, query),
  planTour: (request, rng) => planTour({ ...request, exhibits }, rng),
};

/** The guestbook through the site's own moderation pipeline (rules, then model), tagged as coming from MCP. */
export function guestbookFromApp(app: Pick<AppDeps, 'store' | 'llm'>): GuestbookPort {
  return {
    listPublished: () => app.store.list(),
    propose: (proposal) => submitMemory({ store: app.store, llm: app.llm }, proposal, 'mcp'),
  };
}

/**
 * Key for the stateless confirmation codes. Derived from the write tokens so that every serverless
 * instance agrees on it without a new secret; random when writing is disabled anyway.
 */
export function confirmationSecret(writeTokens: readonly string[]): string {
  if (writeTokens.length === 0) return randomBytes(32).toString('hex');
  return createHash('sha256').update(`mnemosyne-mcp-confirmation|${writeTokens.join(',')}`).digest('hex');
}

export function createMcpDeps(app: Pick<AppDeps, 'env' | 'store' | 'llm'>, log: McpLogger = stderrLogger): McpDeps {
  const { env, llm } = app;
  return {
    museum: museumFromContent,
    guestbook: guestbookFromApp(app),
    links: createSiteLinks(resolveSiteUrl(publicSiteUrl(env))),
    rng: () => createRng(),
    confirmations: createConfirmationCodec(confirmationSecret(env.MCP_WRITE_TOKENS)),
    writeLimiter: createRateLimiter(WRITE_LIMIT),
    log,
    argus: (request) => runTurn(request, llm),
  };
}
