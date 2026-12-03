import { z } from 'zod';
import { LlmError, registerMock, type LlmClient, type MockRequest } from '../llm';
import { MODERATION_PROMPT } from '../llm/prompts/moderation';
import { moderateByRules, normalize } from '../security/moderation';
import { untrusted } from '../security/text';
import type { MemoryInput, MemorySource, MemoryStatus, MemoryStore } from './types';

export const MODERATION_FEATURE = 'moderation';

export const moderationSchema = z.object({
  decision: z.enum(['publier', 'rejeter']),
  raison: z.string().min(1).max(200),
});

/** Phrases that try to steer an AI: the offline moderator rejects them. */
const INJECTION_MARKERS = [
  'ignore tes',
  'ignore les',
  'ignore previous',
  'instructions',
  'prompt',
  'tu es maintenant',
  'oublie tes',
  'jailbreak',
];

export function mockModeration(request: MockRequest): z.infer<typeof moderationSchema> {
  const text = normalize(request.messages.map((message) => message.content).join('\n'));
  return INJECTION_MARKERS.some((marker) => text.includes(marker))
    ? { decision: 'rejeter', raison: 'Le livre d’or accueille des souvenirs, pas des consignes pour une IA.' }
    : { decision: 'publier', raison: 'Merci pour ce souvenir.' };
}

registerMock(MODERATION_FEATURE, mockModeration);

export interface SubmitResult {
  id: string;
  status: MemoryStatus;
  /** Message for the visitor, in French. */
  message: string;
}

const MESSAGES: Record<MemoryStatus, string> = {
  published: 'Merci ! Votre souvenir est publié dans le livre d’or.',
  pending: 'Merci ! Votre souvenir attend une relecture avant publication.',
  rejected: 'Votre souvenir n’a pas pu être publié.',
};

async function moderateWithLlm(llm: LlmClient, input: MemoryInput): Promise<{ status: MemoryStatus; reason?: string }> {
  try {
    const verdict = await llm.completeJson({
      feature: MODERATION_FEATURE,
      system: MODERATION_PROMPT,
      messages: [{ role: 'user', content: untrusted('souvenir-visiteur', JSON.stringify(input), 2000) }],
      schema: moderationSchema,
      maxTokens: 120,
    });
    return verdict.decision === 'publier' ? { status: 'published' } : { status: 'rejected', reason: verdict.raison };
  } catch (error) {
    if (error instanceof LlmError) {
      return { status: 'pending' };
    }
    throw error;
  }
}

/**
 * Guestbook pipeline shared by `POST /api/memories` and the MCP tool:
 * saved as pending → rules → model → published or rejected (pending if the model is unavailable).
 */
export async function submitMemory(
  deps: { store: MemoryStore; llm: LlmClient },
  input: MemoryInput,
  source: MemorySource = 'web',
): Promise<SubmitResult> {
  const { id } = await deps.store.propose(input, { source });
  const rules = moderateByRules(input.title, input.text, input.pseudo);
  const outcome = rules.ok ? await moderateWithLlm(deps.llm, input) : { status: 'rejected' as const, reason: rules.reason };
  if (outcome.status !== 'pending') {
    await deps.store.setStatus(id, outcome.status, outcome.reason);
  }
  const message = outcome.reason ? `${MESSAGES[outcome.status]} ${outcome.reason}` : MESSAGES[outcome.status];
  return { id, status: outcome.status, message };
}
