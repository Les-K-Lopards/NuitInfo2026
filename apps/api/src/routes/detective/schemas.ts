import { z } from 'zod';

/** Ce que le juge LLM doit renvoyer, validé avant tout usage. */
export const judgeOutputSchema = z.object({
  taunt: z.string().min(1).max(400),
  question: z.string().min(1).max(400),
  evidence: z
    .array(
      z.object({
        turn: z.number().int().min(1).max(8),
        label: z.string().min(1).max(200),
        weight: z.number().min(-3).max(3),
        quote: z.string().max(160).optional(),
      }),
    )
    .max(3),
});

export type JudgeOutput = z.infer<typeof judgeOutputSchema>;
