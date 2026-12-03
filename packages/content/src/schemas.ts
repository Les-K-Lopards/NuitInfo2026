import { z } from 'zod';

export const eraSchema = z.enum(['archive', 'future']);
export const roomIdSchema = z.enum([
  'sante-vivant',
  'climat-energie',
  'espace',
  'numerique-ia',
  'societe-inclusion',
  'cabinet-curiosites',
]);
export const audienceSchema = z.enum(['tous', 'enfants', 'experts']);

export const sourceSchema = z.object({
  label: z.string().min(1),
  url: z.url({ protocol: /^https$/ }),
});

export const exhibitSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    year: z.number().int().min(2006).max(2046),
    era: eraSchema,
    roomId: roomIdSchema,
    summary: z.string().min(1).max(280),
    story: z.string().min(1),
    easyRead: z.string().min(1),
    impact: z.string().min(1),
    people: z.array(z.string()),
    tags: z.array(z.string()),
    happyAccident: z.boolean().optional(),
    sources: z.array(sourceSchema),
    image: z.object({ alt: z.string().min(1), motif: z.string().min(1) }),
    quiz: z
      .object({
        question: z.string().min(1),
        choices: z.array(z.string()).min(2),
        answerIndex: z.number().int().min(0),
        explanation: z.string().min(1),
      })
      .optional(),
  })
  .refine((exhibit) => exhibit.era === 'future' || exhibit.sources.length > 0, {
    message: 'Une œuvre de l’ère archive doit citer au moins une source',
    path: ['sources'],
  });

export const roomSchema = z.object({
  id: roomIdSchema,
  title: z.string().min(1),
  subtitle: z.string(),
  description: z.string(),
  accent: z.string().min(1),
  icon: z.string().min(1),
});

export const tourSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string(),
  exhibitIds: z.array(z.string()),
  durationMinutes: z.number().int().positive(),
  audience: audienceSchema,
});

export const exhibitionSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  kind: z.enum(['permanent', 'temporary', 'curiosity']),
  description: z.string(),
  exhibitIds: z.array(z.string()),
});

export const bluffCardSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  year: z.number().int(),
  claim: z.string().min(1),
  debunk: z.string().min(1),
  relatedExhibitId: z.string().optional(),
});
