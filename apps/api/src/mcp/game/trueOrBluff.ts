import { createHash } from 'node:crypto';

import { cardFromBluff, cardFromExhibit, drawBluffCard, ELO } from '@mnemosyne/core/casino';
import type { BetOutcome, BluffRoundCard } from '@mnemosyne/core/casino';
import type { BluffCard, Exhibit } from '@mnemosyne/core/museum';
import type { Rng } from '@mnemosyne/core/shared';

/**
 * Stateless « Vrai ou Bluff » for the MCP, on top of the site's own game core (@mnemosyne/core/casino).
 * The only MCP-specific part is the card id: an opaque digest, so the answer never travels with
 * the question (raw exhibit and bluff ids would give it away) and nothing is stored between calls.
 */

export interface McpCard {
  opaqueId: string;
  card: BluffRoundCard;
}

export function opaqueCardId(card: Pick<BluffRoundCard, 'id' | 'truth'>): string {
  const digest = createHash('sha256').update([card.truth, card.id].join(':')).digest('hex');
  return `carte-${digest.slice(0, 12)}`;
}

function withOpaqueId(card: BluffRoundCard): McpCard {
  return { opaqueId: opaqueCardId(card), card };
}

export function drawMcpCard(exhibits: readonly Exhibit[], bluffs: readonly BluffCard[], rng: Rng): McpCard | undefined {
  const card = drawBluffCard({ exhibits, bluffs, playerRating: ELO.initial, itemRatings: {}, seen: [] }, rng);
  return card ? withOpaqueId(card) : undefined;
}

export function findMcpCard(exhibits: readonly Exhibit[], bluffs: readonly BluffCard[], opaqueId: string): McpCard | undefined {
  const truths = exhibits.filter((exhibit) => exhibit.era === 'archive').map(cardFromExhibit);
  return [...truths, ...bluffs.map(cardFromBluff)].map(withOpaqueId).find((entry) => entry.opaqueId === opaqueId);
}

const OVERCONFIDENT = 0.85;

export function fortunaVerdict(outcome: Pick<BetOutcome, 'correct' | 'confidence'>): string {
  const sure = outcome.confidence >= OVERCONFIDENT;
  if (outcome.correct && sure) {
    return 'Fortuna s’incline : sûr de toi, et tu avais raison. Le hasard n’y est pour rien.';
  }
  if (outcome.correct) {
    return 'Fortuna sourit : bonne réponse, et tu as gardé une part de doute. C’est exactement ce qu’on attend d’un esprit critique.';
  }
  if (sure) {
    return 'Fortuna rafle la mise : tu étais très sûr… et tu t’es trompé. C’est ainsi qu’on se fait avoir par une IA qui « hallucine » avec aplomb.';
  }
  return 'Fortuna l’emporte, de peu : tu t’es trompé, mais ton doute limite la casse. Douter, c’est déjà se protéger.';
}
