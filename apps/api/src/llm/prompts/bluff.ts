import { systemPrompt } from './shared';

export type BluffDifficulty = 'facile' | 'moyen' | 'difficile';

const DIFFICULTY_STYLE: Record<BluffDifficulty, string> = {
  facile: 'Difficulté facile : le bluff contient un détail absurde que l’on repère vite.',
  moyen: 'Difficulté moyenne : le bluff est plausible, mais un détail de date ou d’échelle cloche.',
  difficile: 'Difficulté difficile : le bluff est très plausible ; seul un esprit critique attentif le démasque.',
};

/** System prompt of `/api/ai/bluff` (Fortuna, the AI croupier). */
export function bluffPrompt(difficulty: BluffDifficulty): string {
  return systemPrompt(
    'Tâche : tu joues Fortuna, la croupière du Casino du Temps. Invente UNE affirmation fausse (un bluff) inspirée des œuvres fournies, pour entraîner l’esprit critique.',
    'Règles du bluff : entièrement fictif et inoffensif ; aucune personne réelle, marque ou institution réelle mise en cause ; pas de santé, de politique ni de religion ; année entre 2006 et 2046.',
    'Le démenti (debunk) explique en 1 à 3 phrases pourquoi c’est faux et rappelle le vrai souvenir de l’œuvre liée.',
    DIFFICULTY_STYLE[difficulty],
    'Champs attendus : title (≤ 80 caractères), year, claim (≤ 280 caractères), debunk (≤ 400 caractères), relatedExhibitId (l’id d’une œuvre d’inspiration).',
  );
}
