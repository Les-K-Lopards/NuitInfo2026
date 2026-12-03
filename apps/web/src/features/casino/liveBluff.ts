/**
 * Bluff inventé en direct par l'IA de Fortuna (`POST /api/ai/bluff`). La réponse est une donnée non
 * fiable : validée par le schéma zod du contenu, puis bornée (identifiant, année, longueurs, œuvre
 * liée connue) et affichée en texte brut.
 */
import { bluffCardSchema } from '@mnemosyne/content';
import type { BluffDifficulty } from '@mnemosyne/core/casino';
import { LAST_ARCHIVE_YEAR, type BluffCard } from '@mnemosyne/core/museum';

export const LIVE_BLUFF_ENDPOINT = '/api/ai/bluff';
export const AI_TIMEOUT_MS = 15_000;
const FIRST_ARCHIVE_YEAR = 2006;
const MAX_FIELD_LENGTH = 1_200;
const SAFE_ID = /^[\w-]{1,64}$/;

/** Les bluffs se déguisent en archives : année plausible, textes de taille raisonnable. */
function withinBounds(card: BluffCard): boolean {
  const texts = [card.title, card.claim, card.debunk];
  return (
    SAFE_ID.test(card.id) &&
    card.year >= FIRST_ARCHIVE_YEAR &&
    card.year <= LAST_ARCHIVE_YEAR &&
    texts.every((t) => t.trim().length > 0 && t.length <= MAX_FIELD_LENGTH)
  );
}

export function parseBluffCard(body: unknown, knownExhibitIds: ReadonlySet<string> = new Set()): BluffCard | undefined {
  const raw = typeof body === 'object' && body !== null ? (body as Record<string, unknown>).card : undefined;
  const parsed = bluffCardSchema.safeParse(raw);
  if (!parsed.success || !withinBounds(parsed.data)) {
    return undefined;
  }
  const { id, title, year, claim, debunk, relatedExhibitId } = parsed.data;
  const card: BluffCard = { id: `ia-${id}`, title: title.trim(), year, claim: claim.trim(), debunk: debunk.trim() };
  return relatedExhibitId && knownExhibitIds.has(relatedExhibitId) ? { ...card, relatedExhibitId } : card;
}

export async function fetchLiveBluff(
  difficulty: BluffDifficulty,
  knownExhibitIds: ReadonlySet<string>,
  fetchImpl: typeof fetch = fetch,
): Promise<BluffCard | undefined> {
  try {
    const response = await fetchImpl(LIVE_BLUFF_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ difficulty }),
      signal: AbortSignal.timeout(AI_TIMEOUT_MS),
    });
    return response.ok ? parseBluffCard(await response.json(), knownExhibitIds) : undefined;
  } catch {
    return undefined;
  }
}
