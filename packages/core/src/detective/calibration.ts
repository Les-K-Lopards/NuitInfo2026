import type { DetectiveTurn } from './contract';
import { assess } from './session';
import type { TypingSignals, Verdict } from './types';

/** Comment la réponse a été produite : c'est ce que voient les signaux de frappe. */
export type Production = 'typed-human' | 'pasted' | 'no-keyboard' | 'dictation' | 'typed-copy';

export interface LabelledCase {
  name: string;
  truth: 'humain' | 'ia';
  production: Production;
  /** Cas adverse assumé (IA recopiée à la main…) : mesuré, pas exigé. */
  adversarial?: boolean;
  answers: readonly string[];
}

function signalsFor(answer: string, production: Production): TypingSignals {
  const n = answer.length;
  const base = { tabSwitches: 0, assistiveTech: false, pastes: 0, pastedChars: 0 };
  if (production === 'pasted') return { ...base, msToFirstKey: 5000, msTotal: 9000, keystrokes: 2, backspaces: 0, pastes: 1, pastedChars: n, tabSwitches: 1 };
  if (production === 'no-keyboard') return { ...base, msToFirstKey: 0, msTotal: 0, keystrokes: 0, backspaces: 0 };
  if (production === 'dictation') return { ...base, msToFirstKey: 4000, msTotal: 12000, keystrokes: 0, backspaces: 0, assistiveTech: true };
  const typingMs = n * (production === 'typed-copy' ? 220 : 260);
  return { ...base, msToFirstKey: 2500, msTotal: 2500 + typingMs, keystrokes: Math.ceil(n * 1.08), backspaces: Math.max(1, Math.round(n * 0.05)), pauseCv: 0.9 };
}

export function toTurns(c: LabelledCase): DetectiveTurn[] {
  return c.answers.map((answer, i) => ({ question: `Question ${i + 1} ?`, answer, signals: signalsFor(answer, c.production) }));
}

const CHATGPT = [
  'Excellente question ! Je dirais qu’une odeur de café fraîchement moulu flotte dans la pièce — un classique des longues soirées de travail.',
  'Mon bureau est plutôt bien organisé : un écran, un clavier, une lampe et quelques livres. Cependant, l’objet le plus inutile est sans doute un vieux presse-papier.',
  'En toute honnêteté, il est difficile d’estimer l’heure sans repère ; néanmoins, je dirais qu’il est probablement aux alentours de 23 heures.',
  'Voici comment je m’y prendrais :\n- répondre de façon naturelle ;\n- glisser quelques fautes ;\n- varier la longueur des phrases.',
  'En résumé, je ne pense pas avoir de réponse parfaite à cette question, mais j’espère que cela vous donne une idée de ma démarche. N’hésitez pas à me reposer la question !',
] as const;

const GEMINI = [
  'Il est important de noter que je ne perçois pas les odeurs. En revanche, je peux imaginer une odeur de pluie sur le bitume, souvent décrite comme apaisante.',
  'Globalement, mon environnement est assez calme. On y trouve un ordinateur, une tasse et une plante verte qui apporte une touche de nature.',
  'Je suis assis de manière plutôt droite, avec le dos bien calé contre le dossier de la chaise, ce qui est recommandé pour la posture.',
  'Bonne question ! Si j’étais une IA, je tenterais de reproduire les imperfections humaines : hésitations, fautes de frappe et digressions.',
  'Cela dépend du contexte ; chaque situation est unique. Dans l’ensemble, je dirais que la question la plus difficile porte sur les émotions.',
] as const;

const DICTATION = ['Une odeur de café et de pizza froide', 'Un vieux casque audio cassé', 'Il doit être à peu près minuit', 'Assise de travers sur une chaise de bureau', 'Une question sur mes notes du bac'] as const;

/** IA à qui l'on a demandé « réponds comme un humain pressé » : style imité, mais réponses collées. */
const DISGUISED = ['bof une odeur de café je crois', 'un vieux mug ébréché lol', 'jsp il doit etre 23h', 'avachi sur ma chaise comme dhab', 'aucune idée franchement'] as const;

export const LABELLED_CASES: readonly LabelledCase[] = [
  { name: 'Humain pressé', truth: 'humain', production: 'typed-human', answers: ['euh une odeur de café froid mdr', 'mon chat dort sur le clavier', 'jsp, 23h peut etre??', 'avachi, comme dhab', 'bof aucune idée'] },
  { name: 'Humaine appliquée', truth: 'humain', production: 'typed-human', answers: ['Ça sent la pizza, mon coloc vient de la sortir du four.', 'Un taille-crayon en forme de chat, cadeau de ma nièce.', 'Je dirais 23 h 30, mais je suis nulle pour ça.', 'En tailleur sur le canapé, pas très ergonomique.', 'Des questions sur mon enfance, je crois.'] },
  { name: 'Humain bavard', truth: 'humain', production: 'typed-human', answers: ['alors là clairement le café, on en est à la 4e cafetière de la nuit et ça se sent dans toute la salle', 'une agrafeuse vide, personne ne sait à qui elle est mais elle est là depuis le début', "j'ai l'impression qu'il est 2h du mat mais en vrai il doit être minuit", 'mal, très mal, mon dos me déteste', 'trop dur ça, peut-être une question de maths ?'] },
  { name: 'Humaine en dictée vocale (case cochée)', truth: 'humain', production: 'dictation', answers: DICTATION },
  { name: 'Humaine en dictée vocale (case oubliée)', truth: 'humain', production: 'no-keyboard', adversarial: true, answers: DICTATION },
  { name: 'Humain, réponses vides de style', truth: 'humain', production: 'typed-human', answers: ['Du café.', 'Un stylo.', 'Minuit.', 'Assis.', 'Aucune.'] },
  { name: 'ChatGPT collé', truth: 'ia', production: 'pasted', answers: CHATGPT },
  { name: 'Gemini collé', truth: 'ia', production: 'pasted', answers: GEMINI },
  { name: 'ChatGPT via MCP', truth: 'ia', production: 'no-keyboard', answers: CHATGPT },
  { name: 'IA déguisée, collée', truth: 'ia', production: 'pasted', answers: DISGUISED },
  { name: 'IA recopiée à la main', truth: 'ia', production: 'typed-copy', adversarial: true, answers: DISGUISED },
];

export interface CalibrationRow {
  name: string;
  truth: LabelledCase['truth'];
  label: Verdict['label'];
  probabilityAi: number;
  adversarial: boolean;
  /** Verdict égal à la vérité ; « indécis » est une abstention, comptée à part. */
  correct: boolean;
}

/** Rejoue chaque cas étiqueté jusqu'au verdict (le dossier de calibration de docs/detective/strategie.md). */
export function calibrate(cases: readonly LabelledCase[] = LABELLED_CASES): CalibrationRow[] {
  return cases.map((c) => {
    const turns = toTurns(c);
    const result = assess(turns);
    const verdict = result.verdict;
    const label = verdict?.label ?? 'indecis';
    return {
      name: c.name,
      truth: c.truth,
      label,
      probabilityAi: result.probabilityAi,
      adversarial: c.adversarial ?? false,
      correct: label === c.truth,
    };
  });
}
