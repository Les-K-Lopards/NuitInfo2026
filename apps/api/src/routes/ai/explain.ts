import type { Exhibit } from '@mnemosyne/core/museum';
import { z } from 'zod';
import { pickBySeed, readPayload, registerMock, type LlmClient } from '../../llm';
import { explainPrompt, type ExplainLevel } from '../../llm/prompts/explain';
import { toPlainText } from '../../security/text';
import { exhibitFactSchema, toFact, type ExhibitFact } from './facts';

export const EXPLAIN_FEATURE = 'explain';

const levelSchema = z.enum(['enfant', 'falc', 'expert']);

export const explainInputSchema = z.object({
  exhibitId: z.string().min(1).max(80),
  level: levelSchema,
});

export type ExplainInput = z.infer<typeof explainInputSchema>;

const explainPayloadSchema = z.object({ level: levelSchema, exhibit: exhibitFactSchema });

const CHILD_OPENERS = ['Imagine un peu :', 'Tu sais quoi ?', 'Écoute bien cette histoire :'] as const;

function sourcesSentence(fact: ExhibitFact): string {
  return fact.sources && fact.sources.length > 0 ? ` Sources : ${fact.sources.join(', ')}.` : '';
}

const TEMPLATES: Record<ExplainLevel, (fact: ExhibitFact, seed: number) => string> = {
  enfant: (fact, seed) => {
    const future = fact.era === 'future' ? ' Attention : ce souvenir est imaginé, il n’est pas encore arrivé !' : '';
    return `${pickBySeed(CHILD_OPENERS, seed)} en ${fact.year}, il y a eu « ${fact.title} ». ${fact.easyRead}${future} Pourquoi c’est important ? ${fact.impact}`;
  },
  falc: (fact) => {
    const future = fact.era === 'future' ? ' Ce souvenir est imaginé.' : '';
    return `${fact.title}.\nAnnée : ${fact.year}.${future}\n${fact.easyRead}`;
  },
  expert: (fact) => {
    const future = fact.era === 'future' ? ' Il s’agit d’une fiction prospective du musée.' : '';
    return `« ${fact.title} » (${fact.year}).${future} ${fact.story ?? fact.summary} Portée : ${fact.impact}${sourcesSentence(fact)}`;
  },
};

/** Deterministic explanation written from the exhibit label. */
export function templateExplanation(level: ExplainLevel, fact: ExhibitFact, seed: number): string {
  return TEMPLATES[level](fact, seed);
}

registerMock(EXPLAIN_FEATURE, (request) => {
  const payload = readPayload(request, explainPayloadSchema);
  return payload
    ? templateExplanation(payload.level, payload.exhibit, request.seed)
    : 'Cette œuvre a sa fiche complète sur son cartel.';
});

/** Explains an exhibit at the requested level, from its label only. */
export async function explainExhibit(llm: LlmClient, exhibit: Exhibit, level: ExplainLevel): Promise<string> {
  const payload = { level, exhibit: toFact(exhibit, level === 'expert') };
  const text = await llm.completeText({
    feature: EXPLAIN_FEATURE,
    system: explainPrompt(level),
    messages: [{ role: 'user', content: JSON.stringify(payload) }],
    maxTokens: level === 'expert' ? 600 : 350,
  });
  return toPlainText(text, 3000);
}
