/**
 * Poids des indices, en log-odds (positif = IA, négatif = humain).
 * Une table unique pour que la calibration (ARG-3) ne touche qu'ici.
 */
export const WEIGHTS = {
  aiDisclosure: 2.5,
  assistantFormula: 0.8,
  hedge: 0.4,
  hedgeCap: 1.2,
  emDash: 0.7,
  semicolon: 0.3,
  markdown: 0.9,
  longAnswer: 0.3,
  veryLongAnswer: 0.8,
  terseAnswer: -0.4,
  uniformSentences: 0.5,
  burstySentences: -0.3,
  richVocabulary: 0.4,
  flawlessForm: 0.4,
  typographicApostrophe: 0.3,
  casualMarker: -0.6,
  informalForm: -0.3,
  letterStretch: -0.4,
  emphaticPunctuation: -0.3,
  decorativeEmoji: 0.5,
  expressiveEmoji: -0.4,
  manipulation: 0.8,
  emptyAnswer: -0.2,
  noTyping: 2,
  pasteMajor: 1.8,
  pasteMinor: 0.8,
  pasteTrace: 0.3,
  tabSwitch: 0.4,
  tabSwitchCap: 1.2,
  superhumanSpeed: 1.2,
  humanSpeed: -0.3,
  missingKeystrokes: 1,
  corrections: -0.6,
  noCorrections: 0.4,
  instantStart: 0.3,
  metronomicTyping: 0.8,
  irregularTyping: -0.4,
  uniformLengths: 0.6,
  constantRigor: 0.4,
  lipogramPerfect: 0.4,
  lipogramSlip: -0.3,
  refusedError: 0.6,
  playedError: -0.3,
  restatesQuestion: 0.5,
  sameMold: 0.5,
  contradiction: 0.8,
} as const;

/** Les indices de frappe comptent moins quand le visiteur déclare une aide technique. */
export const ASSISTIVE_FACTOR = 0.3;
/** Une seule réponse ne peut pas peser plus que ça dans un sens ou dans l'autre. */
export const TURN_CAP = 2.5;
/** Rendements décroissants : la k-ième répétition d'un même indice ne compte que DECAY^k (indices corrélés). */
export const REPEAT_DECAY = 0.6;
/** Tempérance du modèle naïf : les indices ne sont pas vraiment indépendants. */
export const TEMPERATURE = 0.85;

export const MIN_TURNS = 5;
export const MAX_TURNS = 8;
/** Verdict anticipé dès 5 réponses si la probabilité dépasse ce seuil (ou passe sous 1 - seuil). */
export const EARLY_CERTAINTY = 0.9;
export const AI_THRESHOLD = 0.75;
export const HUMAN_THRESHOLD = 0.25;
