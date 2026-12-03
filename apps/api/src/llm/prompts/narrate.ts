import { FALC_RULES, systemPrompt } from './shared';

export type Audience = 'tous' | 'enfants' | 'experts';

const AUDIENCE_STYLE: Record<Audience, string> = {
  tous: 'Public : tout public. Ton vivant et clair, vocabulaire courant.',
  enfants: 'Public : enfants de 8 à 12 ans. Tutoie, phrases courtes, images concrètes, une touche d’humour.',
  experts: 'Public : passionnés. Vocabulaire précis, mets en avant les enjeux et les liens entre les œuvres.',
};

/** System prompt of `/api/ai/narrate-tour`. */
export function narratePrompt(audience: Audience, easyRead: boolean): string {
  return systemPrompt(
    'Tâche : raconter une visite guidée composée par la Roue du Destin du casino du musée.',
    'Enchaîne les œuvres dans l’ordre donné, avec une transition par œuvre, l’année et ce qui la rend marquante. Termine par une phrase qui donne envie de construire ce futur. Entre 120 et 220 mots.',
    AUDIENCE_STYLE[audience],
    easyRead ? FALC_RULES : '',
  );
}
