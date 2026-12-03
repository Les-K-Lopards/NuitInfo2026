import { z } from 'zod';

export const MAX_ANSWER_CHARS = 2000;
/** Une réplique d'Argus = pique (≤ 400) + question (≤ 400), ou la présentation suivie d'une question. */
export const MAX_QUESTION_CHARS = 1200;
const MAX_MS = 24 * 60 * 60 * 1000;
const count = z.number().int().min(0).max(1_000_000);

export const typingSignalsSchema = z.object({
  msToFirstKey: z.number().min(0).max(MAX_MS),
  msTotal: z.number().min(0).max(MAX_MS),
  keystrokes: count,
  backspaces: count,
  pastes: count,
  pastedChars: count,
  tabSwitches: count,
  assistiveTech: z.boolean(),
  pauseCv: z.number().min(0).max(100).optional(),
});

export const turnSchema = z.object({
  question: z.string().max(MAX_QUESTION_CHARS),
  answer: z.string().max(MAX_ANSWER_CHARS),
  signals: typingSignalsSchema,
});

/** Corps de POST /api/detective/turn (partagé par l'API, le web et le MCP) : tout l'interrogatoire, le serveur ne garde rien. */
export const turnRequestSchema = z.object({
  turns: z.array(turnSchema).max(8),
});

export type TurnRequest = z.infer<typeof turnRequestSchema>;

export const evidenceSchema = z.object({
  id: z.string(),
  weight: z.number(),
  reason: z.string(),
  quote: z.string().optional(),
});

export const verdictSchema = z.object({
  label: z.enum(['humain', 'ia', 'indecis']),
  probabilityAi: z.number().min(0).max(1),
  reasons: z.array(z.string()),
  limits: z.array(z.string()),
});

export const turnResponseSchema = z.object({
  reply: z.string(),
  evidence: z.array(evidenceSchema),
  probabilityAi: z.number().min(0).max(1),
  done: z.boolean(),
  verdict: verdictSchema.optional(),
  /** `llm` si le juge a répondu, `offline` pour le repli (banque de questions et heuristiques seules). */
  source: z.enum(['llm', 'offline']),
});

export type TurnResponse = z.infer<typeof turnResponseSchema>;
