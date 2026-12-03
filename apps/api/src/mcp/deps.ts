import type { Era, Exhibit, BluffCard, Room, RoomId, Tour, VisitorProfile } from '@mnemosyne/core/museum';
import type { TurnRequest, TurnResponse } from '@mnemosyne/core/detective';
import type { Rng } from '@mnemosyne/core/shared';

import type { SiteLinks } from './links';
import type { ConfirmationCodec } from './security/confirmation';
import type { RateLimiter } from './security/rateLimit';

/**
 * Everything the MCP tools need, injected so that tests run on fixtures
 * and production wires the real content, core logic and guestbook store.
 */

export interface ExhibitQuery {
  text?: string;
  roomId?: RoomId;
  era?: Era;
  yearFrom?: number;
  yearTo?: number;
}

export interface TourRequest {
  profile: VisitorProfile;
  minutes: number;
  interests?: string[];
}

export interface MuseumPort {
  readonly exhibits: readonly Exhibit[];
  readonly rooms: readonly Room[];
  readonly bluffs: readonly BluffCard[];
  getExhibit(id: string): Exhibit | undefined;
  searchExhibits(query: ExhibitQuery): Exhibit[];
  planTour(request: TourRequest, rng: Rng): Tour;
}

export interface MemoryProposal {
  title: string;
  year: number;
  text: string;
  pseudo: string;
}

export type MemoryStatus = 'pending' | 'published' | 'rejected';

export interface GuestbookEntry extends MemoryProposal {
  id: string;
}

export interface GuestbookPort {
  listPublished(): Promise<readonly GuestbookEntry[]>;
  propose(proposal: MemoryProposal, origin: { clientId: string }): Promise<{ id: string; status: MemoryStatus }>;
}

export type McpLogger = (event: string, data: Readonly<Record<string, string | number | boolean | undefined>>) => void;

export interface McpDeps {
  museum: MuseumPort;
  guestbook: GuestbookPort;
  links: SiteLinks;
  /** A fresh random source per call (crypto-backed in production, seeded in tests). */
  rng: () => Rng;
  confirmations: ConfirmationCodec;
  writeLimiter: RateLimiter;
  log: McpLogger;
  /** One stateless turn of Argus, the same engine as POST /api/detective/turn. */
  argus: (request: TurnRequest) => Promise<TurnResponse>;
}
