import { getCopy } from '@mnemosyne/content';

/** Textes de l'interface d'Argus ; `argus.json` (antigravity-2) peut surcharger chaque clé. */
export const DEFAULT_ARGUS_COPY = {
  title: 'Argus, le détective',
  intro:
    'Argus, le détective du musée, vous pose 5 à 8 questions. Il devine ensuite si vous êtes un humain ou une IA, ' +
    'et explique son verdict avec ses raisons et ses doutes. Physionomiste du Casino du Temps, il accorde le statut VIP aux humains qu’il reconnaît.',
  privacyNotice:
    'Vos réponses et la façon dont vous tapez (durées, collages, corrections, jamais les touches elles-mêmes) sont envoyées au serveur, ' +
    'et éventuellement à un modèle d’IA, pour l’analyse. Rien n’est conservé. Aucune limite de temps.',
  startButton: 'Entrer dans le bureau d’Argus',
  quitButton: 'Quitter l’interrogatoire',
  assistiveLabel: 'J’utilise une aide technique (dictée, clavier virtuel…)',
  assistiveHint: 'Argus tiendra trois fois moins compte de votre façon de taper.',
  answerLabel: 'Votre réponse',
  sendButton: 'Répondre',
  waiting: 'Argus réfléchit…',
  gaugeLabel: 'Soupçon d’Argus',
  verdictTitle: 'Verdict d’Argus',
  verdictHuman: 'Humain',
  verdictAi: 'IA',
  verdictUndecided: 'Indécis',
  verdictReasonsTitle: 'Ses raisons',
  verdictLimitsTitle: 'Ses limites, honnêtement',
  exportButton: 'Télécharger le procès-verbal (Markdown)',
  restartButton: 'Recommencer l’interrogatoire',
  vipGranted: 'Statut VIP accordé au Casino du Temps, et 50 jetons offerts.',
  quitMessage: 'Vous partez déjà ? Sans rancune. La porte reste ouverte, revenez quand vous voulez.',
  offlineNotice: 'Argus travaille hors ligne : il s’appuie sur sa banque de questions et ses seuls indices mesurés.',
};

export type ArgusCopy = typeof DEFAULT_ARGUS_COPY;

export function argusCopy(): ArgusCopy {
  const overrides = getCopy('argus');
  const merged = { ...DEFAULT_ARGUS_COPY };
  for (const key of Object.keys(DEFAULT_ARGUS_COPY) as (keyof ArgusCopy)[]) {
    const value = overrides[key];
    if (typeof value === 'string' && value.trim().length > 0) merged[key] = value;
  }
  return merged;
}
