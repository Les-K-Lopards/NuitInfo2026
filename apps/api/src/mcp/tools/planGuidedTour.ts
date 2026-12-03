import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod';

import type { VisitorProfile } from '@mnemosyne/core/museum';

import type { McpDeps } from '../deps';
import { bilingual, toolError, toolResult } from './results';
import { exhibitSummarySchema, summarizeExhibit } from './schemas';

const interestSchema = z.string().trim().min(2).max(40);

const inputSchema = z.object({
  interests: z
    .array(interestSchema)
    .max(8)
    .optional()
    .describe('Centres d’intérêt du visiteur (ex. « espace », « climat », « IA », « santé »). / Visitor interests.'),
  duration_minutes: z
    .number()
    .int()
    .min(10)
    .max(180)
    .describe('Durée disponible pour la visite, en minutes (10–180). / Available time in minutes.'),
  audience: z
    .enum(['tous', 'enfants', 'experts'])
    .optional()
    .describe('Public : « tous » (défaut), « enfants » ou « experts ». / Audience.'),
  easy_read: z.boolean().optional().describe('Besoin de textes FALC, faciles à lire. / Needs easy-to-read texts.'),
  audio: z.boolean().optional().describe('Préférence pour l’audio (lecture à voix haute). / Prefers audio.'),
  reduced_motion: z.boolean().optional().describe('Éviter les animations. / Avoid animations.'),
});

const outputSchema = z.object({
  title: z.string(),
  description: z.string(),
  durationMinutes: z.number(),
  audience: z.string(),
  stops: z.array(exhibitSummarySchema.extend({ order: z.number() })),
  url: z.string(),
});

export function registerPlanGuidedTour(server: McpServer, deps: McpDeps): void {
  server.registerTool(
    'plan_guided_tour',
    {
      title: 'Planifier une visite guidée',
      description: bilingual(
        'Compose une visite guidée personnalisée du musée selon les intérêts, la durée, le public et les besoins ' +
          'd’accessibilité (FALC, audio, sans animation). Utilise le même planificateur que la Roue du Destin du site. ' +
          'Renvoie les étapes dans l’ordre et un lien /visite qui ouvre le site avec cette visite déjà chargée : ' +
          'donne ce lien à l’utilisateur.',
        'Builds a personalised museum tour from interests, time, audience and accessibility needs, with the same planner as ' +
          'the site’s Wheel of Fate. Returns ordered stops and a /visite link that opens the site with the tour loaded.',
      ),
      inputSchema,
      outputSchema,
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    async (input) => {
      const interests = input.interests?.map((interest) => interest.toLowerCase()) ?? [];
      const profile: VisitorProfile = {
        interests: Object.fromEntries(interests.map((interest) => [interest, 1])),
        visited: [],
        audience: input.audience ?? 'tous',
        needs: {
          easyRead: input.easy_read === true,
          audio: input.audio === true,
          reducedMotion: input.reduced_motion === true,
        },
      };
      const tour = deps.museum.planTour({ profile, minutes: input.duration_minutes, interests }, deps.rng());
      const stops = tour.exhibitIds
        .map((id) => deps.museum.getExhibit(id))
        .filter((exhibit) => exhibit !== undefined)
        .map((exhibit, index) => ({ order: index + 1, ...summarizeExhibit(exhibit, deps.museum.rooms, deps.links) }));
      deps.log('tool', { tool: 'plan_guided_tour', stops: stops.length });
      if (stops.length === 0) {
        return toolError('Impossible de composer une visite avec ces critères : élargis les intérêts ou la durée. / No tour found.');
      }
      const url = deps.links.tour(
        stops.map((stop) => stop.id),
        tour.title,
      );
      const data = {
        title: tour.title,
        description: tour.description,
        durationMinutes: tour.durationMinutes,
        audience: profile.audience,
        stops,
        url,
      };
      const text = [
        `${tour.title} — environ ${tour.durationMinutes} min`,
        tour.description,
        ...stops.map((stop) => `${stop.order}. ${stop.year} · ${stop.title} (${stop.roomTitle}) — ${stop.url}`),
        `Ouvrir la visite sur le site : ${url}`,
      ];
      return toolResult(text.join('\n'), data);
    },
  );
}
