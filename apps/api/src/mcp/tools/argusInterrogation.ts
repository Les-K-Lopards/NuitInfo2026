import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod';

import { MAX_ANSWER_CHARS, MAX_QUESTION_CHARS, turnResponseSchema } from '@mnemosyne/core/detective';
import type { TurnRequest } from '@mnemosyne/core/detective';

import type { McpDeps } from '../deps';
import { bilingual, toolError, toolResult } from './results';

const MAX_TURNS = 8;

const inputSchema = z.object({
  transcript: z
    .array(
      z.object({
        question: z.string().max(MAX_QUESTION_CHARS).describe('La question posée par Argus, recopiée telle quelle.'),
        answer: z.string().min(1).max(MAX_ANSWER_CHARS).describe('Ta réponse à cette question.'),
      }),
    )
    .max(MAX_TURNS)
    .describe(
      'Tout l’interrogatoire jusqu’ici (vide pour commencer), avec ta nouvelle réponse en dernier. Le serveur ne garde ' +
        'rien : renvoie la transcription complète à chaque appel. / The whole interrogation so far, newest answer last.',
    ),
});

/**
 * What the detective really observes from an MCP client: no keystroke, no pause, the whole answer
 * arriving at once. These are the true signals of this channel, not a handicap made up for the demo.
 */
function mcpSignals(answer: string): TurnRequest['turns'][number]['signals'] {
  return {
    msToFirstKey: 0,
    msTotal: 0,
    keystrokes: 0,
    backspaces: 0,
    pastes: 1,
    pastedChars: answer.length,
    tabSwitches: 0,
    assistiveTech: false,
  };
}

export function registerArgusInterrogation(server: McpServer, deps: McpDeps): void {
  server.registerTool(
    'argus_interrogation',
    {
      title: 'Passer l’interrogatoire d’Argus',
      description: bilingual(
        'Argus, le détective du musée, interroge son interlocuteur pour deviner s’il parle à un humain ou à une IA ' +
          '(5 à 8 questions). Commence avec transcript vide : Argus pose sa première question. Réponds ensuite en ' +
          'renvoyant toute la transcription avec ta réponse en dernier. Argus combine le style des réponses et les ' +
          'signaux de saisie réels de ce canal (via MCP : aucune frappe, réponse arrivée d’un bloc) et rend un verdict ' +
          'expliqué, avec ses limites. Jeu en lecture seule : rien n’est enregistré.',
        'Argus, the museum detective, interrogates you to tell a human from an AI (5–8 questions). Start with an empty ' +
          'transcript; then resend the whole transcript with your newest answer last. Argus weighs answer style and the ' +
          'real input signals of this channel, then gives an explained verdict with its limits. Read-only game.',
      ),
      inputSchema,
      outputSchema: turnResponseSchema.extend({ playOnSite: z.string() }),
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    async ({ transcript }) => {
      const turns = transcript.map((turn) => ({ ...turn, signals: mcpSignals(turn.answer) }));
      const response = await deps.argus({ turns }).catch(() => undefined);
      if (!response) {
        deps.log('tool_failed', { tool: 'argus_interrogation' });
        return toolError('Argus est momentanément indisponible : réessaie dans un instant. / Argus is unavailable.');
      }
      const playOnSite = deps.links.argus();
      deps.log('tool', { tool: 'argus_interrogation', turns: turns.length, done: response.done });
      const percent = Math.round(response.probabilityAi * 100);
      const lines = [`Argus : ${response.reply}`, `Probabilité « IA » estimée : ${percent} %.`];
      if (response.verdict) {
        lines.push(
          `Verdict : ${response.verdict.label}.`,
          ...response.verdict.reasons.map((reason) => `- ${reason}`),
          `Limites : ${response.verdict.limits.join(' ')}`,
        );
      } else {
        lines.push('Réponds en renvoyant toute la transcription, avec cette question et ta réponse en dernier.');
      }
      lines.push(`Passer l’interrogatoire en personne : ${playOnSite}`);
      return toolResult(lines.join('\n'), { ...response, playOnSite });
    },
  );
}
