import type { AuthInfo, CallToolResult, InputRequiredResult, McpServer, ServerContext } from '@modelcontextprotocol/server';
import { acceptedContent, inputRequired, inputResponse } from '@modelcontextprotocol/server';
import * as z from 'zod';

import type { McpDeps, MemoryProposal } from '../deps';
import { canWrite } from '../security/auth';
import { cleanVisitorText, frameVisitorText, UNTRUSTED_NOTICE } from '../security/visitorText';
import { memoryInputSchema } from '../../store';
import { bilingual, toolError, toolResult } from './results';

export type ProtocolEra = 'modern' | 'legacy';

export interface RequestScope {
  era: ProtocolEra;
  authInfo?: AuthInfo;
}

/** Same bounds as the site form (memoryInputSchema, apps/api/src/store), so both doors accept the same memories. */
const LIMITS = { title: 80, text: 600, pseudo: 30 } as const;
const fields = memoryInputSchema.shape;

const inputSchema = z.object({
  title: fields.title.describe('Titre du souvenir (3–80 caractères). / Memory title.'),
  year: fields.year.describe('Année du souvenir, entre 2006 et 2046. / Year, 2006–2046.'),
  text: fields.text.describe('Le souvenir lui-même (10–600 caractères, sans lien). / The memory text, no links.'),
  pseudo: fields.pseudo.describe('Pseudonyme public (2–30 caractères : lettres, chiffres, espaces, tirets, points). / Pen name.'),
  confirmation_code: z
    .string()
    .max(12)
    .optional()
    .describe(
      'Seulement à la 2e étape, si le serveur l’a demandé : le code renvoyé par le 1er appel, après accord explicite de ' +
        'l’utilisateur. / Only on step 2, after the user explicitly approved: the code returned by step 1.',
    ),
});

const statusSchema = z.enum(['confirmation_required', 'cancelled', 'pending', 'published', 'rejected']);

const outputSchema = z.object({
  status: statusSchema,
  preview: z.object({ title: z.string(), year: z.number(), text: z.string(), pseudo: z.string() }),
  memoryId: z.string().optional(),
  confirmationCode: z.string().optional(),
  expiresInMinutes: z.number().optional(),
  guestbookUrl: z.string(),
});

type Output = z.infer<typeof outputSchema>;
type ToolOutcome = CallToolResult | InputRequiredResult;

const confirmationSchema = z.object({
  confirm: z.boolean().meta({ title: 'Oui, publier ce souvenir dans le livre d’or public' }),
});

const CONFIRM_KEY = 'confirm';

function clean(input: MemoryProposal): MemoryProposal {
  return {
    title: cleanVisitorText(input.title, LIMITS.title).replaceAll('\n', ' '),
    year: input.year,
    text: cleanVisitorText(input.text, LIMITS.text),
    pseudo: cleanVisitorText(input.pseudo, LIMITS.pseudo).replaceAll('\n', ' '),
  };
}

function containsLink(proposal: MemoryProposal): boolean {
  const all = `${proposal.title} ${proposal.text} ${proposal.pseudo}`.toLowerCase();
  return ['://', 'www.', 'mailto:'].some((marker) => all.includes(marker));
}

function previewText(proposal: MemoryProposal): string {
  return [
    `Titre : ${frameVisitorText('titre', proposal.title, LIMITS.title)}`,
    `Année : ${proposal.year}`,
    `Texte : ${frameVisitorText('texte', proposal.text, LIMITS.text)}`,
    `Pseudo : ${frameVisitorText('pseudo', proposal.pseudo, LIMITS.pseudo)}`,
  ].join('\n');
}

function humanSummary(proposal: MemoryProposal): string {
  return `« ${proposal.title} » (${proposal.year}) par ${proposal.pseudo} :\n${proposal.text}`;
}

type Confirmation = { kind: 'confirmed' } | { kind: 'cancelled' } | { kind: 'ask'; result: ToolOutcome };

export function registerProposeFutureMemory(server: McpServer, deps: McpDeps, scope: RequestScope): void {
  function output(status: Output['status'], preview: MemoryProposal, extra: Partial<Output> = {}): Output {
    return { status, preview, guestbookUrl: deps.links.guestbook(), ...extra };
  }

  function cancelled(preview: MemoryProposal): CallToolResult {
    return toolResult(
      'Publication annulée par l’utilisateur : rien n’a été écrit. / Cancelled by the user: nothing was written.',
      output('cancelled', preview),
    );
  }

  function supportsForm(): boolean {
    return server.server.getClientCapabilities()?.elicitation?.form !== undefined;
  }

  /** 2026-07-28 era: the form travels back as an `input_required` result, then the client retries. */
  function confirmByInputRequired(message: string, ctx: ServerContext): Confirmation {
    const view = inputResponse(ctx.mcpReq.inputResponses, CONFIRM_KEY);
    if (view.kind === 'elicit' && view.action !== 'accept') return { kind: 'cancelled' };
    const answer = acceptedContent(ctx.mcpReq.inputResponses, CONFIRM_KEY, confirmationSchema);
    if (answer) return { kind: answer.confirm ? 'confirmed' : 'cancelled' };
    const request = inputRequired.elicit({ message, requestedSchema: confirmationSchema });
    return { kind: 'ask', result: inputRequired({ inputRequests: { [CONFIRM_KEY]: request } }) };
  }

  /** 2025 era with a session (stdio): the server pushes `elicitation/create` mid-call. */
  async function confirmByElicitation(message: string, ctx: ServerContext): Promise<Confirmation> {
    const result = await ctx.mcpReq.elicitInput({
      mode: 'form',
      message,
      requestedSchema: {
        type: 'object',
        properties: { confirm: { type: 'boolean', title: 'Oui, publier ce souvenir dans le livre d’or public' } },
        required: ['confirm'],
      },
    });
    return { kind: result.action === 'accept' && result.content?.confirm === true ? 'confirmed' : 'cancelled' };
  }

  async function confirmWithUser(
    proposal: MemoryProposal,
    clientId: string,
    code: string | undefined,
    ctx: ServerContext,
  ): Promise<Confirmation> {
    if (supportsForm()) {
      const message = `Publier ce souvenir dans le livre d’or public de Mnémosyne ?\n\n${humanSummary(proposal)}`;
      return scope.era === 'modern' ? confirmByInputRequired(message, ctx) : confirmByElicitation(message, ctx);
    }
    return confirmByCode(proposal, clientId, code);
  }

  /** Clients without forms (and stateless 2025 HTTP): preview plus a code bound to the exact payload. */
  function confirmByCode(proposal: MemoryProposal, clientId: string, code: string | undefined): Confirmation {
    if (code === undefined) {
      const confirmationCode = deps.confirmations.mint(clientId, proposal);
      const text = [
        'CONFIRMATION REQUISE — rien n’a encore été publié.',
        'Montre cet aperçu à l’utilisateur et demande-lui son accord explicite. Seulement s’il accepte, rappelle ' +
          `propose_future_memory avec exactement les mêmes champs et confirmation_code « ${confirmationCode} » ` +
          `(valable ${deps.confirmations.validityMinutes} minutes).`,
        previewText(proposal),
        UNTRUSTED_NOTICE,
      ];
      return {
        kind: 'ask',
        result: toolResult(
          text.join('\n'),
          output('confirmation_required', proposal, {
            confirmationCode,
            expiresInMinutes: deps.confirmations.validityMinutes,
          }),
        ),
      };
    }
    if (deps.confirmations.verify(clientId, proposal, code)) return { kind: 'confirmed' };
    return {
      kind: 'ask',
      result: toolError(
        'Code de confirmation invalide ou expiré, ou champs modifiés depuis l’aperçu. Rappelle le tool sans ' +
          'confirmation_code pour obtenir un nouvel aperçu. / Invalid or expired code, or fields changed.',
      ),
    };
  }

  server.registerTool(
    'propose_future_memory',
    {
      title: 'Proposer un souvenir au livre d’or',
      description: bilingual(
        'ÉCRITURE — Propose un « souvenir du futur » au livre d’or public du musée (visible en direct sur la page ' +
          '/livre-dor après modération). Exige un jeton Bearer et l’accord explicite de l’utilisateur : le serveur ' +
          'affiche une confirmation si ton client le permet, sinon il renvoie un aperçu et un code à repasser au 2e appel. ' +
          'N’appelle ce tool que si l’utilisateur l’a demandé ; n’invente jamais sa confirmation. Ne supprime ni ne ' +
          'modifie rien. Renvoie le statut : pending, published ou rejected.',
        'WRITE — Proposes a memory to the museum’s public guestbook (shown live on /livre-dor after moderation). Requires a ' +
          'Bearer token and the user’s explicit consent: an elicitation form when supported, otherwise a preview plus a code ' +
          'to send back on a second call. Only call it when the user asked; never fake their consent.',
      ),
      inputSchema,
      outputSchema,
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    },
    async (input, ctx): Promise<ToolOutcome> => {
      const authInfo = ctx.http?.authInfo ?? scope.authInfo;
      if (!canWrite(authInfo)) {
        deps.log('write_refused', { tool: 'propose_future_memory', reason: 'unauthenticated' });
        return toolError(
          'Authentification requise : ce tool écrit dans le livre d’or et exige un jeton Bearer (voir docs/mcp/README.md). ' +
            'Les tools de lecture restent utilisables sans jeton. / Bearer token required for this write tool.',
        );
      }
      const clientId = authInfo.clientId;
      const proposal = clean(input);
      if (containsLink(proposal)) {
        return toolError('Les liens et adresses ne sont pas acceptés dans le livre d’or. / Links are not allowed.');
      }
      if (!memoryInputSchema.safeParse(proposal).success) {
        return toolError('Souvenir invalide une fois nettoyé des caractères invisibles (longueurs ou pseudo). / Invalid once cleaned.');
      }
      const confirmation = await confirmWithUser(proposal, clientId, input.confirmation_code, ctx);
      if (confirmation.kind === 'ask') return confirmation.result;
      if (confirmation.kind === 'cancelled') {
        deps.log('write_cancelled', { tool: 'propose_future_memory', clientId });
        return cancelled(proposal);
      }
      const quota = deps.writeLimiter.hit(`write:${clientId}`);
      if (!quota.allowed) {
        deps.log('write_refused', { tool: 'propose_future_memory', reason: 'rate_limited', clientId });
        return toolError(`Trop de propositions : réessaie dans ${quota.retryAfterSeconds} s. / Rate limited.`);
      }
      const saved = await deps.guestbook.propose(proposal, { clientId });
      deps.log('write', { tool: 'propose_future_memory', clientId, status: saved.status, memoryId: saved.id });
      const outcome: Record<typeof saved.status, string> = {
        published: 'Souvenir publié : il apparaît déjà dans le livre d’or.',
        pending: 'Souvenir reçu : il apparaîtra dans le livre d’or après modération.',
        rejected: 'Souvenir refusé par la modération du musée.',
      };
      const text = [outcome[saved.status], `Livre d’or : ${deps.links.guestbook()}`, previewText(proposal), UNTRUSTED_NOTICE];
      return toolResult(text.join('\n'), output(saved.status, proposal, { memoryId: saved.id }));
    },
  );
}
