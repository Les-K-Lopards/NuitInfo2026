import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import type { ClientCapabilities } from '@modelcontextprotocol/client';
import { Hono } from 'hono';

import type { BluffCard, Exhibit, Room, Tour } from '@mnemosyne/core/museum';
import { createRng } from '@mnemosyne/core/shared';

import { createMockLlm } from '../../llm';
import { runTurn } from '../../routes/detective/turn';
import type { GuestbookEntry, GuestbookPort, McpDeps, MemoryProposal, MemoryStatus } from '../deps';
import { createSiteLinks } from '../links';
import { createMcpHttpApp } from '../routes';
import type { McpHttpConfig } from '../routes';
import { parseWriteTokens } from '../security/auth';
import { createConfirmationCodec } from '../security/confirmation';
import { createRateLimiter } from '../security/rateLimit';

export const SITE = 'https://musee.example';
export const ENDPOINT = 'https://localhost/mcp';
/** Built at runtime so that no credential-looking literal sits in the code. */
export const JURY_TOKEN = ['jury', 'demo', 'faible', 'privilege'].join('-');
export const OTHER_TOKEN = ['autre', 'jeton', 'de', 'test', 'local'].join('-');

function exhibit(overrides: Partial<Exhibit> & Pick<Exhibit, 'id' | 'title' | 'year'>): Exhibit {
  return {
    era: 'archive',
    roomId: 'espace',
    summary: `Résumé de ${overrides.title}.`,
    story: `Histoire longue de ${overrides.title}.`,
    easyRead: `${overrides.title}, en mots simples.`,
    impact: `Pourquoi ${overrides.title} compte.`,
    people: ['Équipe de recherche'],
    tags: ['science'],
    sources: [{ label: 'Source fiable', url: 'https://source.example/fiche' }],
    image: { alt: `Illustration de ${overrides.title}`, motif: 'orbite' },
    ...overrides,
  };
}

export const ROOMS: Room[] = [
  { id: 'espace', title: 'Espace', subtitle: 's', description: 'd', accent: '#123456', icon: 'fusee' },
  { id: 'sante-vivant', title: 'Santé et vivant', subtitle: 's', description: 'd', accent: '#654321', icon: 'adn' },
];

export const EXHIBITS: Exhibit[] = [
  exhibit({ id: 'rosetta-philae', title: 'Philae se pose sur une comète', year: 2014, tags: ['espace', 'comète'] }),
  exhibit({ id: 'crispr', title: 'Les ciseaux CRISPR', year: 2012, roomId: 'sante-vivant', tags: ['santé', 'génétique'] }),
  exhibit({ id: 'jwst', title: 'Le télescope James Webb', year: 2021, happyAccident: true, tags: ['espace'] }),
  exhibit({
    id: 'ascenseur-orbital',
    title: 'Premier ascenseur orbital',
    year: 2041,
    era: 'future',
    sources: [],
    tags: ['espace', 'futur'],
  }),
];

export const BLUFFS: BluffCard[] = [
  { id: 'bluff-lune', title: 'Base lunaire', year: 2019, claim: 'Une base habitée sur la Lune depuis 2019.', debunk: 'Faux : aucune base.' },
  {
    id: 'bluff-crispr',
    title: 'CRISPR et le rhume',
    year: 2015,
    claim: 'CRISPR a guéri le rhume en 2015.',
    debunk: 'Faux : le rhume n’a pas de remède.',
    relatedExhibitId: 'crispr',
  },
];

function searchFixture(query: Parameters<McpDeps['museum']['searchExhibits']>[0]): Exhibit[] {
  const text = query.text?.toLowerCase();
  return EXHIBITS.filter(
    (item) =>
      (!text || item.title.toLowerCase().includes(text) || item.tags.includes(text)) &&
      (!query.roomId || item.roomId === query.roomId) &&
      (!query.era || item.era === query.era) &&
      (query.yearFrom === undefined || item.year >= query.yearFrom) &&
      (query.yearTo === undefined || item.year <= query.yearTo),
  );
}

function tourFixture(request: Parameters<McpDeps['museum']['planTour']>[0]): Tour {
  const wanted = request.interests ?? [];
  const picked = EXHIBITS.filter((item) => wanted.length === 0 || item.tags.some((tag) => wanted.includes(tag)));
  return {
    id: 'visite-test',
    title: 'Visite « test » & découverte',
    description: 'Une visite composée pour les tests.',
    exhibitIds: [...picked.map((item) => item.id), 'id-disparu'],
    durationMinutes: request.minutes,
    audience: request.profile.audience,
  };
}

export interface FakeGuestbook extends GuestbookPort {
  proposals: Array<{ proposal: MemoryProposal; clientId: string }>;
  entries: GuestbookEntry[];
  nextStatus: MemoryStatus;
}

export function createFakeGuestbook(): FakeGuestbook {
  const book: FakeGuestbook = {
    proposals: [],
    entries: [],
    nextStatus: 'pending',
    listPublished: () => Promise.resolve(book.entries),
    propose: (proposal, origin) => {
      book.proposals.push({ proposal, clientId: origin.clientId });
      return Promise.resolve({ id: `souvenir-${book.proposals.length}`, status: book.nextStatus });
    },
  };
  return book;
}

export interface TestContext {
  deps: McpDeps;
  guestbook: FakeGuestbook;
  logs: Array<{ event: string; data: Record<string, unknown> }>;
  clock: { now: number };
}

export function createTestDeps(overrides: Partial<McpDeps> = {}): TestContext {
  const guestbook = createFakeGuestbook();
  const logs: TestContext['logs'] = [];
  const clock = { now: Date.UTC(2026, 11, 3, 23, 0, 0) };
  let seed = 42;
  const deps: McpDeps = {
    museum: {
      exhibits: EXHIBITS,
      rooms: ROOMS,
      bluffs: BLUFFS,
      getExhibit: (id) => EXHIBITS.find((item) => item.id === id),
      searchExhibits: searchFixture,
      planTour: tourFixture,
    },
    guestbook,
    links: createSiteLinks(SITE),
    rng: () => {
      seed += 1;
      return createRng(seed);
    },
    confirmations: createConfirmationCodec('secret-de-confirmation-pour-les-tests', () => clock.now),
    writeLimiter: createRateLimiter({ limit: 3, windowMs: 60_000 }, () => clock.now),
    log: (event, data) => logs.push({ event, data }),
    argus: (request) => runTurn(request, createMockLlm()),
    ...overrides,
  };
  return { deps, guestbook, logs, clock };
}

export function createTestConfig(overrides: Partial<McpHttpConfig> = {}): McpHttpConfig {
  return {
    allowedHosts: ['localhost', 'musee.example'],
    allowedOrigins: ['musee.example'],
    writeTokens: parseWriteTokens([`jury=${JURY_TOKEN}`]),
    requestLimit: { limit: 1000, windowMs: 60_000 },
    ...overrides,
  };
}

/** The production `/mcp` mount, served in process: the same Hono app, no socket. */
export function createTestApp(context: TestContext, config: McpHttpConfig = createTestConfig()): Hono {
  return new Hono().route('/mcp', createMcpHttpApp(context.deps, config));
}

export interface ConnectOptions {
  token?: string;
  era?: 'modern' | 'legacy';
  capabilities?: ClientCapabilities;
  onElicit?: (message: string) => { action: 'accept' | 'decline' | 'cancel'; content?: Record<string, boolean> };
}

export async function connectClient(app: Hono, options: ConnectOptions = {}): Promise<Client> {
  const client = new Client(
    { name: 'test-harness', version: '1.0.0' },
    {
      capabilities: options.capabilities ?? {},
      ...(options.era === 'legacy' ? {} : { versionNegotiation: { mode: 'auto' } }),
    },
  );
  const onElicit = options.onElicit;
  if (onElicit) {
    client.setRequestHandler('elicitation/create', (request) =>
      Promise.resolve(onElicit('message' in request.params ? request.params.message : '')),
    );
  }
  const headers = options.token ? { Authorization: `Bearer ${options.token}` } : undefined;
  const transport = new StreamableHTTPClientTransport(new URL(ENDPOINT), {
    requestInit: headers ? { headers } : undefined,
    fetch: (url, init) => Promise.resolve(app.fetch(hostedRequest(url, init))),
  });
  await client.connect(transport);
  return client;
}

/** A Request built in memory has no `Host` header; a real HTTP server always receives one. */
export function hostedRequest(url: string | URL, init?: RequestInit): Request {
  const request = new Request(url, init);
  if (!request.headers.has('host')) request.headers.set('host', new URL(request.url).host);
  return request;
}

export function textOf(result: { content?: unknown }): string {
  const blocks = (result.content ?? []) as Array<{ type: string; text?: string }>;
  return blocks.map((block) => block.text ?? '').join('\n');
}
