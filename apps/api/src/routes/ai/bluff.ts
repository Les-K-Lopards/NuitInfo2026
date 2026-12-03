import type { BluffCard, Exhibit } from '@mnemosyne/core/museum';
import { z } from 'zod';
import { pickBySeed, readPayload, registerMock, stableSeed, type LlmClient } from '../../llm';
import { bluffPrompt, type BluffDifficulty } from '../../llm/prompts/bluff';
import { toPlainText } from '../../security/text';
import { exhibitFactSchema, toFact, type ExhibitFact } from './facts';

export const BLUFF_FEATURE = 'bluff';
export const MIN_YEAR = 2006;
export const MAX_YEAR = 2046;
const INSPIRATIONS = 3;

export const bluffInputSchema = z.object({
  difficulty: z.enum(['facile', 'moyen', 'difficile']).default('moyen'),
});

export type BluffInput = z.infer<typeof bluffInputSchema>;

/** What the model must return (validated, then repaired once if needed). */
export const bluffOutputSchema = z.object({
  title: z.string().min(3).max(80),
  year: z.number().int().min(MIN_YEAR).max(MAX_YEAR),
  claim: z.string().min(10).max(280),
  debunk: z.string().min(10).max(400),
  relatedExhibitId: z.string().max(80).optional(),
});

type BluffOutput = z.infer<typeof bluffOutputSchema>;

const bluffPayloadSchema = z.object({
  difficulty: z.enum(['facile', 'moyen', 'difficile']),
  exhibits: z.array(exhibitFactSchema).min(1),
});

/** Picks the source of randomness (the shared `Rng` of `@mnemosyne/core/shared` fits). */
export interface Picker {
  pick<T>(items: readonly T[]): T;
}

function clampYear(year: number): number {
  return Math.min(MAX_YEAR, Math.max(MIN_YEAR, year));
}

type Template = (fact: ExhibitFact) => Omit<BluffOutput, 'relatedExhibitId'>;

const TEMPLATES: Record<BluffDifficulty, readonly Template[]> = {
  facile: [
    (fact) => ({
      title: `${fact.title}, version chocolat`,
      year: fact.year,
      claim: `En ${fact.year}, le premier prototype de « ${fact.title} » aurait été sculpté en chocolat pour un salon gourmand, puis dévoré par le public.`,
      debunk: `Bluff ! Aucun chocolatier dans cette histoire. Le vrai souvenir : ${fact.summary}`,
    }),
    (fact) => ({
      title: `Le chat inventeur de ${fact.year}`,
      year: fact.year,
      claim: `« ${fact.title} » serait né en ${fact.year} parce qu’un chat de laboratoire a marché sur un clavier au bon moment.`,
      debunk: `Bluff ! Les chats n’y sont pour rien. Le vrai souvenir : ${fact.summary}`,
    }),
  ],
  moyen: [
    (fact) => ({
      title: `${fact.title}, en avance sur son temps`,
      year: clampYear(fact.year - 9),
      claim: `« ${fact.title} » existait déjà en ${clampYear(fact.year - 9)}, soit bien avant la date retenue par les historiens.`,
      debunk: `Bluff ! La bonne date est ${fact.year}. ${fact.summary}`,
    }),
    (fact) => ({
      title: `${fact.title} et ses dix milliards d’utilisateurs`,
      year: fact.year,
      claim: `Dès ${fact.year}, « ${fact.title} » aurait concerné plus de dix milliards de personnes.`,
      debunk: `Bluff ! La Terre ne comptait pas dix milliards d’habitants. Le vrai souvenir : ${fact.summary}`,
    }),
  ],
  difficile: [
    (fact) => ({
      title: `Le prix du jury artificiel`,
      year: fact.year,
      claim: `En ${fact.year}, « ${fact.title} » aurait reçu un prix international décerné par un jury entièrement composé d’intelligences artificielles.`,
      debunk: `Bluff ! Ce prix et ce jury n’ont jamais existé. Le vrai souvenir : ${fact.summary}`,
    }),
    (fact) => ({
      title: `${fact.title}, un détournement ?`,
      year: clampYear(fact.year + 1),
      claim: `« ${fact.title} » aurait d’abord été conçu pour un tout autre usage, puis détourné par hasard en ${clampYear(fact.year + 1)}.`,
      debunk: `Bluff plausible, mais inventé : rien n’indique un tel détournement. Le vrai souvenir : ${fact.summary}`,
    }),
  ],
};

function cut(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}

/** Deterministic bluff built from one of the inspiration exhibits. */
export function templateBluff(difficulty: BluffDifficulty, facts: readonly ExhibitFact[], seed: number): BluffOutput {
  const fact = pickBySeed(facts, seed >>> 3);
  const draft = pickBySeed(TEMPLATES[difficulty], seed)(fact);
  return {
    title: cut(draft.title, 80),
    year: draft.year,
    claim: cut(draft.claim, 280),
    debunk: cut(draft.debunk, 400),
    relatedExhibitId: fact.id,
  };
}

registerMock(BLUFF_FEATURE, (request) => {
  const payload = readPayload(request, bluffPayloadSchema);
  return payload ? templateBluff(payload.difficulty, payload.exhibits, request.seed) : undefined;
});

/** Up to three distinct inspiration exhibits, drawn with the shared randomness. */
export function pickInspirations(all: readonly Exhibit[], picker: Picker, count = INSPIRATIONS): Exhibit[] {
  const pool = [...all];
  const picked: Exhibit[] = [];
  while (picked.length < count && pool.length > 0) {
    const exhibit = picker.pick(pool);
    picked.push(exhibit);
    pool.splice(pool.indexOf(exhibit), 1);
  }
  return picked;
}

/** Fortuna invents a harmless bluff card inspired by real museum exhibits. */
export async function generateBluff(
  llm: LlmClient,
  inspirations: readonly Exhibit[],
  difficulty: BluffDifficulty,
): Promise<BluffCard> {
  const facts = inspirations.map((exhibit) => toFact(exhibit));
  const output = await llm.completeJson({
    feature: BLUFF_FEATURE,
    system: bluffPrompt(difficulty),
    messages: [{ role: 'user', content: JSON.stringify({ difficulty, exhibits: facts }) }],
    schema: bluffOutputSchema,
    maxTokens: 400,
  });
  const card: BluffCard = {
    id: '',
    title: toPlainText(output.title, 80),
    year: output.year,
    claim: toPlainText(output.claim, 280),
    debunk: toPlainText(output.debunk, 400),
  };
  if (facts.some((fact) => fact.id === output.relatedExhibitId)) {
    card.relatedExhibitId = output.relatedExhibitId;
  }
  card.id = `ia-${stableSeed(JSON.stringify(card)).toString(36)}`;
  return card;
}
