import type { Exhibit } from '@mnemosyne/core/museum';
import { z } from 'zod';
import { pickBySeed, readPayload, registerMock, streamText, type CompleteTextOptions, type LlmClient } from '../../llm';
import { narratePrompt, type Audience } from '../../llm/prompts/narrate';
import { stripControlChars, toPlainText } from '../../security/text';
import { exhibitFactSchema, futureMark, toFact, type ExhibitFact } from './facts';

export const NARRATE_FEATURE = 'narrate-tour';
export const MAX_TOUR_EXHIBITS = 16;

const audienceSchema = z.enum(['tous', 'enfants', 'experts']);
const idSchema = z.string().min(1).max(80);

/** Request body: only the exhibit ids, the audience and the easy-read need reach the model. */
export const narrateInputSchema = z.object({
  tour: z.object({ exhibitIds: z.array(idSchema).min(1).max(MAX_TOUR_EXHIBITS) }),
  profile: z.object({
    audience: audienceSchema,
    needs: z.object({ easyRead: z.boolean() }).optional(),
  }),
});

export type NarrateInput = z.infer<typeof narrateInputSchema>;

const narratePayloadSchema = z.object({
  audience: audienceSchema,
  easyRead: z.boolean(),
  exhibits: z.array(exhibitFactSchema).min(1),
});

type NarratePayload = z.infer<typeof narratePayloadSchema>;

const INTROS: Record<Audience, readonly string[]> = {
  tous: [
    'Bienvenue dans votre visite du destin. La roue a parlé : suivez-moi à travers le temps.',
    'La Roue du Destin vous a composé un parcours unique. Avançons ensemble, souvenir après souvenir.',
  ],
  enfants: [
    'Bienvenue, jeune voyageur du temps ! La roue a choisi ta visite : suis-moi.',
    'Attache ta ceinture temporelle : la roue a tourné, et voici ton voyage !',
  ],
  experts: [
    'La roue a assemblé un parcours exigeant. Voici le fil qui relie ces œuvres.',
    'Un parcours composé par la roue, à lire comme une enquête sur le progrès.',
  ],
};

function stepLabel(index: number, count: number): string {
  if (index === 0) {
    return 'Première étape';
  }
  return index === count - 1 ? 'Enfin' : `Étape ${index + 1}`;
}

function narrateStep(fact: ExhibitFact, index: number, count: number, easyRead: boolean): string {
  const body = easyRead ? fact.easyRead : fact.summary;
  return `${stepLabel(index, count)}, ${fact.year}${futureMark(fact.era)} : « ${fact.title} ». ${body}`;
}

/** Deterministic narration written from the same facts the model receives. */
export function templateNarration(payload: NarratePayload, seed: number): string {
  const steps = payload.exhibits.map((fact, index, all) => narrateStep(fact, index, all.length, payload.easyRead));
  const outro = payload.easyRead
    ? 'Merci pour la visite. Ces souvenirs sont importants. Racontez-les autour de vous.'
    : 'Ces souvenirs s’effacent si personne ne les raconte : à vous de les faire vivre.';
  return [pickBySeed(INTROS[payload.audience], seed), ...steps, outro].join('\n\n');
}

registerMock(NARRATE_FEATURE, (request) => {
  const payload = readPayload(request, narratePayloadSchema);
  return payload ? templateNarration(payload, request.seed) : 'La visite est prête : suivez les cartels, salle après salle.';
});

function narrateRequest(exhibits: readonly Exhibit[], audience: Audience, easyRead: boolean): CompleteTextOptions {
  const payload: NarratePayload = { audience, easyRead, exhibits: exhibits.map((exhibit) => toFact(exhibit)) };
  return {
    feature: NARRATE_FEATURE,
    system: narratePrompt(audience, easyRead),
    messages: [{ role: 'user', content: JSON.stringify(payload) }],
    maxTokens: 700,
  };
}

/** Narrates a tour made of known exhibits (already resolved against the museum content). */
export async function narrateTour(
  llm: LlmClient,
  exhibits: readonly Exhibit[],
  audience: Audience,
  easyRead: boolean,
): Promise<string> {
  return toPlainText(await llm.completeText(narrateRequest(exhibits, audience, easyRead)), 4000);
}

/** Same narration, streamed; each chunk is stripped of control characters and angle brackets. */
export async function* narrateTourStream(
  llm: LlmClient,
  exhibits: readonly Exhibit[],
  audience: Audience,
  easyRead: boolean,
): AsyncGenerator<string> {
  for await (const chunk of streamText(llm, narrateRequest(exhibits, audience, easyRead))) {
    const clean = stripControlChars(chunk).replaceAll('<', '').replaceAll('>', '');
    if (clean !== '') {
      yield clean;
    }
  }
}
