import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod';

import { resolveBet } from '@mnemosyne/core/casino';
import type { Stake } from '@mnemosyne/core/casino';

import type { McpDeps } from '../deps';
import { drawMcpCard, findMcpCard, fortunaVerdict } from '../game/trueOrBluff';
import { bilingual, toolError, toolResult } from './results';

const inputSchema = z.object({
  action: z
    .enum(['draw', 'answer'])
    .describe('« draw » tire une nouvelle carte ; « answer » répond à une carte tirée. / draw a card, or answer one.'),
  card_id: z
    .string()
    .max(40)
    .regex(/^carte-[a-f0-9]+$/, 'Identifiant de carte attendu : carte-…')
    .optional()
    .describe('Pour « answer » : l’id renvoyé par « draw ». / For answer: the card id returned by draw.'),
  answer: z.enum(['vrai', 'bluff']).optional().describe('Pour « answer » : « vrai » ou « bluff ». / For answer: true or bluff.'),
  stake: z
    .number()
    .int()
    .min(1)
    .max(5)
    .optional()
    .describe(
      'Pour « answer » : mise de 1 à 5 jetons fictifs = ta confiance (1 = 55 %, 2 = 65 %, 3 = 75 %, 4 = 85 %, 5 = 95 %). ' +
        'Le score récompense une confiance honnête. / Stake 1–5 = confidence 55–95 %.',
    ),
});

const outputSchema = z.object({
  phase: z.enum(['draw', 'reveal']),
  cardId: z.string(),
  year: z.number(),
  title: z.string(),
  claim: z.string(),
  truth: z.enum(['vrai', 'bluff']).optional(),
  correct: z.boolean().optional(),
  confidence: z.number().optional(),
  brier: z.number().optional(),
  chips: z.number().optional(),
  explanation: z.string().optional(),
  sources: z.array(z.object({ label: z.string(), url: z.string() })).optional(),
  fortuna: z.string().optional(),
  exhibitUrl: z.string().optional(),
  playOnSite: z.string(),
});

export function registerPlayTrueOrBluff(server: McpServer, deps: McpDeps): void {
  server.registerTool(
    'play_true_or_bluff',
    {
      title: 'Jouer à Vrai ou Bluff contre Fortuna',
      description: bilingual(
        'Jeu « Vrai ou Bluff » contre Fortuna, la croupière du Casino du Temps (le même jeu que sur le site). Étape 1 : ' +
          'action « draw » tire une carte : une affirmation datée, soit vraie et sourcée, soit un bluff plausible. ' +
          'Étape 2 : action « answer » avec card_id, answer (« vrai » ou « bluff ») et stake (1–5, ta confiance). ' +
          'Renvoie la révélation, l’explication, les sources, le score de Brier (calibration : être juste ET honnête sur ' +
          'son doute) et le lien vers l’œuvre réelle. Jetons fictifs, aucun argent réel : un entraînement à l’esprit critique.',
        'True-or-bluff game against Fortuna, same game as on the site. Step 1: action "draw" returns a dated claim, true and ' +
          'sourced or a plausible bluff. Step 2: action "answer" with card_id, answer and stake (1–5 = confidence). Returns ' +
          'the reveal, explanation, sources and a Brier calibration score. Play tokens only, no real money.',
      ),
      inputSchema,
      outputSchema,
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    async ({ action, card_id: cardId, answer, stake }) => {
      const { exhibits, bluffs } = deps.museum;
      const playOnSite = deps.links.trueOrBluff();
      if (action === 'draw') {
        const drawn = drawMcpCard(exhibits, bluffs, deps.rng());
        deps.log('tool', { tool: 'play_true_or_bluff', phase: 'draw', ok: drawn !== undefined });
        if (!drawn) return toolError('Le paquet de Fortuna est vide pour le moment. / The deck is empty.');
        const { card } = drawn;
        const text = [
          `Carte ${drawn.opaqueId} — ${card.year} · ${card.title}`,
          `« ${card.claim} »`,
          'Vrai ou bluff ? Réponds avec action « answer », card_id, answer et stake (1–5 selon ta confiance).',
        ];
        return toolResult(text.join('\n'), {
          phase: 'draw' as const,
          cardId: drawn.opaqueId,
          year: card.year,
          title: card.title,
          claim: card.claim,
          playOnSite,
        });
      }
      if (!cardId || !answer || stake === undefined) {
        return toolError('Pour répondre, fournis card_id, answer (« vrai » ou « bluff ») et stake (1–5). / Missing fields.');
      }
      const found = findMcpCard(exhibits, bluffs, cardId);
      if (!found) return toolError(`Carte « ${cardId} » inconnue : tire une nouvelle carte avec action « draw ». / Unknown card.`);
      const { card } = found;
      const outcome = resolveBet(card, answer, stake as Stake);
      const fortuna = fortunaVerdict(outcome);
      const exhibitUrl = card.exhibitId ? deps.links.exhibit(card.exhibitId) : undefined;
      deps.log('tool', { tool: 'play_true_or_bluff', phase: 'reveal', correct: outcome.correct, chips: outcome.chips });
      const text = [
        `${card.truth === 'vrai' ? 'VRAI' : 'BLUFF'} — ${outcome.correct ? 'bonne réponse' : 'raté'} ` +
          `(confiance ${Math.round(outcome.confidence * 100)} %, Brier ${outcome.brier.toFixed(3)}, ` +
          `${outcome.chips > 0 ? '+' : ''}${outcome.chips} jetons fictifs).`,
        fortuna,
        card.explanation,
        ...card.sources.map((source) => `Source : ${source.label} — ${source.url}`),
        ...(exhibitUrl ? [`L’œuvre liée : ${exhibitUrl}`] : []),
        `Rejouer sur le site : ${playOnSite}`,
      ];
      return toolResult(text.join('\n'), {
        phase: 'reveal' as const,
        cardId: found.opaqueId,
        year: card.year,
        title: card.title,
        claim: card.claim,
        truth: card.truth,
        correct: outcome.correct,
        confidence: outcome.confidence,
        brier: outcome.brier,
        chips: outcome.chips,
        explanation: card.explanation,
        sources: card.sources,
        fortuna,
        exhibitUrl,
        playOnSite,
      });
    },
  );
}
