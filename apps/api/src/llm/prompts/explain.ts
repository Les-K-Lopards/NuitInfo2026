import { FALC_RULES, systemPrompt } from './shared';

export type ExplainLevel = 'enfant' | 'falc' | 'expert';

const LEVEL_STYLE: Record<ExplainLevel, string> = {
  enfant: 'Niveau : enfant de 8 ans. Tutoie, compare à la vie quotidienne, 60 à 100 mots.',
  falc: `Niveau : FALC. ${FALC_RULES} 50 à 90 mots.`,
  expert: 'Niveau : expert. Contexte, fonctionnement, limites et portée ; cite les sources par leur nom. 120 à 180 mots.',
};

/** System prompt of `/api/ai/explain`. */
export function explainPrompt(level: ExplainLevel): string {
  return systemPrompt(
    'Tâche : expliquer une œuvre du musée à partir de sa fiche, et de rien d’autre.',
    LEVEL_STYLE[level],
    'Si l’œuvre est de l’ère « futur », dis clairement que c’est un souvenir imaginé.',
  );
}
