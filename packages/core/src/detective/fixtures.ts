import type { DetectiveTurn, ExtendedTypingSignals } from './contract';

/** Signaux neutres : frappe humaine ordinaire, sans collage ni changement d'onglet. */
export function makeSignals(overrides: Partial<ExtendedTypingSignals> = {}): ExtendedTypingSignals {
  return {
    msToFirstKey: 2000,
    msTotal: 12000,
    keystrokes: 40,
    backspaces: 0,
    pastes: 0,
    pastedChars: 0,
    tabSwitches: 0,
    assistiveTech: false,
    ...overrides,
  };
}

/** Frappe humaine plausible pour une réponse : ~4 caractères par seconde, quelques corrections. */
export function humanSignals(answer: string): ExtendedTypingSignals {
  const n = answer.length;
  return makeSignals({ msToFirstKey: 2500, msTotal: 2500 + n * 250, keystrokes: Math.ceil(n * 1.1), backspaces: Math.max(2, Math.ceil(n * 0.05)) });
}

/** Réponse générée ailleurs et collée d'un bloc, après un passage par un autre onglet. */
export function pastedSignals(answer: string): ExtendedTypingSignals {
  return makeSignals({ msToFirstKey: 4000, msTotal: 9000, keystrokes: 2, pastes: 1, pastedChars: answer.length, tabSwitches: 1 });
}

export const HUMAN_ANSWERS = [
  'euh je dirais une pizza froide de la veille mdr',
  'ma fenetre donne sur un parking, y a un chat qui dort sur une voiture',
  "nooon j'ai jamais vu ce film, trop vieux pour moi",
  "bah j'ai mal au dos a force d'etre assis depuis 20h",
  'jsp, peut etre le bruit du clavier de mon voisin??',
  'ok',
  'franchement aucune idée, demande à ma soeur',
  'du café. beaucoup trop de café',
] as const;

export const AI_ANSWERS = [
  "Excellente question ! En tant qu'intelligence artificielle, je n'ai pas de goûts culinaires — cependant, la pizza reste l'un des plats les plus appréciés au monde.",
  'Il est important de noter que mon environnement est numérique ; je n’ai donc pas de fenêtre. Néanmoins, je peux décrire une scène typique : un parc arboré et calme.',
  'Voici quelques éléments de réponse :\n- Le film est un classique.\n- Il a marqué son époque.\n- Sa mise en scène reste remarquable.',
  'Je ne peux pas ressentir de douleur physique. En revanche, je comprends que rester assis longtemps peut provoquer des tensions — pensez à vous étirer régulièrement.',
  'En résumé, plusieurs sons peuvent être perçus dans un environnement de travail : le bruit des claviers, la ventilation et les conversations. N’hésitez pas à préciser votre question !',
  'Globalement, cela dépend du contexte ; chaque situation est unique et mérite une analyse nuancée et approfondie.',
  'En définitive, la réponse la plus honnête consiste à reconnaître la complexité du sujet abordé ici.',
  "J'espère que cela répond à votre question. Par ailleurs, je reste disponible pour approfondir chacun de ces points.",
] as const;

export function turnsFrom(answers: readonly string[], signalsFor: (answer: string) => ExtendedTypingSignals): DetectiveTurn[] {
  return answers.map((answer, i) => ({ question: `Question ${i + 1} ?`, answer, signals: signalsFor(answer) }));
}
