/** Guestbook API client (`/api/memories`), with defensive parsing of every response. */

export interface PublicMemory {
  id: string;
  title: string;
  year: number;
  text: string;
  pseudo: string;
  createdAt: string;
  source: 'web' | 'mcp';
}

export interface MemoryDraft {
  title: string;
  year: number;
  text: string;
  pseudo: string;
  /** Honeypot, always empty for humans. */
  website: string;
}

export type ProposalStatus = 'pending' | 'published' | 'rejected';

export interface ProposalResult {
  status: ProposalStatus;
  message: string;
}

const ENDPOINT = '/api/memories';
const NETWORK_ERROR = 'Le livre d’or est injoignable pour le moment. Réessayez dans un instant.';

/** French message of any thrown value. */
export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isMemory(value: unknown): value is PublicMemory {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.year === 'number' &&
    typeof value.text === 'string' &&
    typeof value.pseudo === 'string' &&
    typeof value.createdAt === 'string' &&
    (value.source === 'web' || value.source === 'mcp')
  );
}

function isStatus(value: unknown): value is ProposalStatus {
  return value === 'pending' || value === 'published' || value === 'rejected';
}

function errorMessage(body: unknown): string {
  if (isRecord(body) && isRecord(body.error) && typeof body.error.message === 'string') {
    return body.error.message;
  }
  return NETWORK_ERROR;
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return (await response.json()) as unknown;
  } catch {
    return null;
  }
}

/** Published memories, newest first. Throws an `Error` with a French message on failure. */
export async function fetchMemories(fetchFn: typeof fetch = fetch): Promise<PublicMemory[]> {
  const response = await fetchFn(ENDPOINT, { headers: { accept: 'application/json' } }).catch(() => {
    throw new Error(NETWORK_ERROR);
  });
  const body = await readJson(response);
  if (!response.ok) {
    throw new Error(errorMessage(body));
  }
  return isRecord(body) && Array.isArray(body.memories) ? body.memories.filter(isMemory) : [];
}

/** Sends a proposal; the server moderates it. Throws an `Error` with a French message on failure. */
export async function proposeMemory(draft: MemoryDraft, fetchFn: typeof fetch = fetch): Promise<ProposalResult> {
  const response = await fetchFn(ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(draft),
  }).catch(() => {
    throw new Error(NETWORK_ERROR);
  });
  const body = await readJson(response);
  if (!response.ok || !isRecord(body) || !isStatus(body.status)) {
    throw new Error(errorMessage(body));
  }
  return { status: body.status, message: typeof body.message === 'string' ? body.message : '' };
}
