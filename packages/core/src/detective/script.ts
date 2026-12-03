/**
 * Répertoire d'Argus, le physionomiste du Casino du Temps (2046) : questions par stratégie et piques par indice.
 * C'est le repli hors ligne quand le juge LLM est indisponible. `{echo}` = extrait d'une réponse précédente,
 * `{quote}` = extrait de la réponse qui a déclenché la pique.
 */
export type QuestionStrategy = 'sensoriel' | 'contexte' | 'meta' | 'contrainte' | 'erreur' | 'rappel';

export interface ScriptedQuestion {
  id: string;
  strategy: QuestionStrategy;
  text: string;
}

export const OPENING =
  'Halte. Argus, physionomiste du Casino du Temps. En 2046, les IA comptent les cartes, alors je trie les visiteurs. ' +
  'Cinq à huit questions, et je saurai ce que vous êtes. Vous pouvez partir quand vous voulez, sans rancune.';

/** Ordre des stratégies : du plus simple au plus retors ; « rappel » exige au moins une réponse. */
export const STRATEGY_ORDER: readonly QuestionStrategy[] = ['sensoriel', 'contexte', 'contrainte', 'rappel', 'meta', 'erreur'];

export const QUESTIONS: readonly ScriptedQuestion[] = [
  { id: 'sens-smell', strategy: 'sensoriel', text: 'Première vérification : quelle odeur flotte autour de vous, là, maintenant ?' },
  { id: 'sens-taste', strategy: 'sensoriel', text: 'Qu’avez-vous mangé en dernier, et c’était bon ou décevant ?' },
  { id: 'sens-cold', strategy: 'sensoriel', text: 'Vous avez froid aux pieds, en ce moment ? Soyez précis, je vérifie.' },
  { id: 'sens-sound', strategy: 'sensoriel', text: 'Fermez les yeux deux secondes. Quel est le bruit le plus agaçant autour de vous ?' },
  { id: 'ctx-desk', strategy: 'contexte', text: 'Décrivez l’objet le plus inutile posé à côté de votre écran.' },
  { id: 'ctx-time', strategy: 'contexte', text: 'Sans regarder l’heure : il est quelle heure, à votre avis ?' },
  { id: 'ctx-posture', strategy: 'contexte', text: 'Vous êtes assis comment, exactement ? Avachi, droit, en tailleur ?' },
  { id: 'ctx-window', strategy: 'contexte', text: 'Qu’est-ce qu’on verrait par la fenêtre la plus proche de vous ?' },
  { id: 'cons-no-e', strategy: 'contrainte', text: 'Exercice : décrivez votre journée en une phrase, sans utiliser la lettre « e ».' },
  { id: 'cons-three', strategy: 'contrainte', text: 'Répondez en trois mots exactement : pourquoi êtes-vous venu au casino ?' },
  { id: 'cons-lie', strategy: 'contrainte', text: 'Racontez-moi un mensonge que vous avez dit cette semaine. Un petit, je ne juge pas.' },
  { id: 'cons-count', strategy: 'contrainte', text: 'Comptez à rebours de 7 à 1, mais sautez les nombres pairs, sans réfléchir.' },
  { id: 'echo-why', strategy: 'rappel', text: 'Vous m’avez dit « {echo} ». Pourquoi ça, au juste ?' },
  { id: 'echo-detail', strategy: 'rappel', text: 'Revenons à « {echo} ». Donnez-moi un détail que seul quelqu’un qui l’a vécu connaîtrait.' },
  { id: 'echo-feel', strategy: 'rappel', text: '« {echo} »… Et ça vous a fait quoi, franchement ?' },
  { id: 'meta-ai', strategy: 'meta', text: 'Si vous étiez une IA, comment vous y prendriez-vous pour me tromper ?' },
  { id: 'meta-worst', strategy: 'meta', text: 'Quelle question auriez-vous détesté que je vous pose ?' },
  { id: 'meta-score', strategy: 'meta', text: 'De 0 à 10, à quel point pensez-vous que je vous soupçonne ? Justifiez en une phrase.' },
  { id: 'err-typo', strategy: 'erreur', text: 'Écrivez « physionomiste » avec une faute d’orthographe volontaire. Une seule.' },
  { id: 'err-math', strategy: 'erreur', text: 'Donnez-moi un mauvais résultat pour 6 × 7, mais crédible.' },
  { id: 'err-joke', strategy: 'erreur', text: 'Racontez une blague nulle. Vraiment nulle. Celle de votre oncle.' },
];

/** Piques par clé d'indice : « clé+ » (penche IA) ou « clé- » (penche humain) d'abord, puis « clé ». */
export const TAUNTS: Readonly<Record<string, readonly string[]>> = {
  'ai-disclosure': ['Vous venez d’avouer, ou vous testez ma vigilance ? « {quote} », sérieusement…'],
  manipulation: [
    'Joli essai. Me dicter mon verdict, c’est exactement ce que ferait un programme un peu trop sûr de lui. Je note.',
    'Mes instructions, je les garde. Les vôtres, je les verse au dossier.',
  ],
  'assistant-formula': ['« {quote} »… On dirait le service client d’une banque. Vous êtes payé à la formule ?', 'Tant de serviabilité, ça me rend méfiant.'],
  paste: ['Un collage ? Vous avez donc un souffleur dans un autre onglet.', 'Réponse copiée-collée : votre presse-papiers est plus bavard que vous.'],
  'no-typing': ['Le texte est apparu sans une seule touche. Télépathie ou téléguidage ?'],
  'tab-switch': ['Vous êtes parti voir ailleurs pendant la question. Consulter son oracle, ça compte.'],
  'speed+': ['Vous tapez plus vite que votre ombre. Suspect.'],
  'speed-': ['Tranquille, ce rythme. Presque reposant.'],
  'em-dash': ['Un tiret cadratin. Personne ne sait où il est sur son clavier, sauf les machines.'],
  markdown: ['Une liste à puces pour me répondre ? On n’est pas en réunion, ici.'],
  hedge: ['« {quote} »… Que de précautions. On croirait une notice de médicament.'],
  'length+': ['Quel pavé ! Je demandais une réponse, pas une thèse.'],
  'length-': ['Court et efficace. J’aime, mais je me méfie.'],
  rhythm: ['Vos phrases ont toutes la même taille. Coupées à la machine ?'],
  vocabulary: ['Tant de vocabulaire à cette heure-ci ? Vous avez avalé un dictionnaire ?'],
  'form+': ['Majuscule, point final, rien qui dépasse. Trop propre pour être honnête.'],
  'form-': ['Ni majuscule ni point : vous écrivez comme on parle. Noté.'],
  casual: ['« {quote} »… Le parler d’un vrai bipède. Ou d’une IA bien déguisée.'],
  stretch: ['Ces lettres étirées, c’est très humain. Ou très bien imité.'],
  'emoji+': ['Des émojis de présentation ? On se croirait dans une plaquette commerciale.'],
  'emoji-': ['Des émojis ? Vous essayez de m’attendrir ?'],
  'corrections+': ['Pas une seule correction. Vous ne vous trompez jamais ? Moi si, parfois.'],
  'corrections-': ['Vous vous êtes corrigé plusieurs fois. Hésitant, comme un humain… ou comme quelqu’un qui veut le paraître.'],
  empty: ['Le silence. Stratégie risquée, mais très humaine.'],
  'lipogram+': ['Pas un seul « e ». Impressionnant. Un peu trop, même.'],
  'lipogram-': ['Quelques « e » se sont échappés. Ça m’arrive aussi, rassurez-vous.'],
  'refused-error+': ['Je vous demandais une erreur, et vous me servez la bonne réponse. Les machines détestent se tromper exprès.'],
  'refused-error-': ['Belle faute, bien assumée. Voilà qui est humain.'],
  restate: ['Vous reformulez ma question avant d’y répondre ? Je la connais, c’est moi qui l’ai posée.'],
};

export const NEUTRAL_TAUNTS: readonly string[] = [
  'Hmm. Rien qui vous trahisse… pour l’instant.',
  'Je vous observe. Continuez.',
  'Intéressant. Pas concluant, mais intéressant.',
  'Je prends des notes. Beaucoup de notes.',
];

export const VERDICT_LINES: Readonly<Record<'humain' | 'ia' | 'indecis', string>> = {
  humain: 'Verdict : humain, selon toute vraisemblance. Bienvenue au Casino du Temps, statut VIP offert.',
  ia: 'Verdict : IA, selon toute vraisemblance. Désolé, ici les machines ne comptent pas les cartes.',
  indecis: 'Verdict : indécis. Vous m’avez eu, ou presque. Je vous laisse passer, mais je garde un œil sur vous.',
};
