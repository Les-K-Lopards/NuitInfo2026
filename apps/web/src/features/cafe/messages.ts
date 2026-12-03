import type { CoffeeLoaderMessages } from '@k-lopards/litha-coffee-loader';

/** Où l'on attend : chaque contexte a ses messages de loader (clés `<contexte>.title`, `.step1`–`.step4`, `.done`). */
export type LoaderContext =
  | 'default'
  | 'museum3d'
  | 'casino'
  | 'argus'
  | 'guestbook'
  | 'sante-vivant'
  | 'climat-energie'
  | 'espace'
  | 'numerique-ia'
  | 'societe-inclusion'
  | 'cabinet-curiosites';

type ContextMessages = Pick<CoffeeLoaderMessages, 'title' | 'steps'> & { done?: string };

/** Valeurs par défaut, remplacées par `packages/content/data/copy/loader.json` quand il est fourni. */
const BUILT_IN: Readonly<Record<LoaderContext, ContextMessages>> = {
  default: {
    title: 'Votre café se prépare',
    steps: ['Mouture des grains…', 'Tassage du café…', 'Le café coule…', 'Encore quelques gouttes…'],
  },
  museum3d: {
    title: 'Le musée 3D se prépare',
    steps: ['Montage des salles…', 'Accrochage des œuvres…', 'Réglage des lumières…', 'Ouverture des portes…'],
    done: 'Bonne visite !',
  },
  casino: {
    title: 'Fortuna réfléchit',
    steps: ['Elle mélange les cartes…', 'Elle consulte ses archives…', 'Elle prépare son bluff…'],
    done: 'À vous de jouer !',
  },
  argus: {
    title: 'Argus vous observe',
    steps: ['Il relit votre message…', 'Il pèse chaque indice…', 'Il rédige son verdict…'],
    done: 'Verdict prêt !',
  },
  guestbook: {
    title: 'Votre souvenir s’imprime',
    steps: ['Choix du papier…', 'Mise en page…', 'Séchage de l’encre…'],
    done: 'Souvenir enregistré !',
  },
  'sante-vivant': {
    title: 'L’aile du vivant s’éveille',
    steps: ['Les cellules se divisent…', 'Le café infuse en douceur…', 'Prise du pouls de l’expo…'],
  },
  'climat-energie': {
    title: 'L’aile du climat se prépare',
    steps: ['Chauffe solaire de l’eau…', 'Grains torréfiés sans carbone…', 'Le vent fait tourner le moulin…'],
  },
  espace: {
    title: 'L’aile de l’espace décolle',
    steps: ['Mise en orbite des grains…', 'Café en apesanteur…', 'Amarrage de la tasse…'],
  },
  'numerique-ia': {
    title: 'L’aile du numérique démarre',
    steps: ['Compilation des grains…', 'Café en cours de téléchargement…', 'Vérification des octets…'],
  },
  'societe-inclusion': {
    title: 'L’aile de la société ouvre',
    steps: ['Une tasse pour chacun…', 'On ajuste la hauteur du comptoir…', 'Tout le monde est servi…'],
  },
  'cabinet-curiosites': {
    title: 'Le cabinet de curiosités s’entrouvre',
    steps: ['On dépoussière les vitrines…', 'Un grain étrange apparaît…', 'Le café a un goût de mystère…'],
  },
};

const STEP_KEYS = ['step1', 'step2', 'step3', 'step4'] as const;

const ROOM_CONTEXTS: readonly LoaderContext[] = [
  'sante-vivant',
  'climat-energie',
  'espace',
  'numerique-ia',
  'societe-inclusion',
  'cabinet-curiosites',
];

/**
 * Messages du loader pour un contexte : textes de `copy` s'ils existent (clés plates
 * `<contexte>.title`, `.step1`–`.step4`, `.done`), sinon valeurs intégrées.
 */
export function loaderMessages(
  context: LoaderContext,
  copy: Readonly<Record<string, string>> = {},
): Partial<CoffeeLoaderMessages> {
  const builtIn = BUILT_IN[context];
  const copiedSteps = STEP_KEYS.map((key) => copy[`${context}.${key}`]).filter(
    (step): step is string => typeof step === 'string' && step.trim() !== '',
  );
  const done = copy[`${context}.done`] ?? builtIn.done;
  return {
    title: copy[`${context}.title`] ?? builtIn.title,
    steps: copiedSteps.length > 0 ? copiedSteps : builtIn.steps,
    ...(done === undefined ? {} : { done }),
  };
}

/** Contexte de loader d'une salle du musée (identifiant inconnu ⇒ `default`). */
export function roomLoaderContext(roomId: string): LoaderContext {
  return ROOM_CONTEXTS.find((context) => context === roomId) ?? 'default';
}

