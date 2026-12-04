import { REPOSITORY_URL } from '../../app/shell/navigation';

export interface JuryChallenge {
  id: string;
  title: string;
  /** Adresse dans le site, ou URL https (dépôt public) quand le défi se voit hors du site. */
  path: string;
  where: string;
  how: string;
  value: string;
  ai: string;
  /** Adresse à brancher, relative au site (affichée en absolu sur la page). */
  endpoint?: string;
  /** Dossier détaillé pour le jury, dans le dépôt public. */
  dossier: { label: string; href: string };
}

const doc = (path: string) => `${REPOSITORY_URL}/blob/main/${path}`;

/** Le sujet national et les cinq défis de la Nuit de l'Info 2026, à leur place dans le musée. */
export const JURY_CHALLENGES: readonly JuryChallenge[] = [
  {
    id: 'musee',
    title: 'Le musée des réussites 2006 → 2046 (sujet national)',
    path: '/salles',
    where: 'Menu « Le musée » : les six salles',
    how: 'Ouvrez une salle puis une œuvre : cartel complet, version facile à lire, lecture audio et quiz. La frise, les visites guidées et la visite 3D présentent les mêmes œuvres.',
    value:
      '30 réussites réelles et sourcées de 2006 à 2026, et 20 souvenirs du futur (2027 à 2046), fictions optimistes clairement signalées.',
    ai: 'Explications adaptées (enfant, facile à lire, expert) et planificateur de visites ; les faits d’archive viennent de sources citées, pas de l’IA.',
    dossier: { label: 'Guide du jury', href: doc('docs/jury/README.md') },
  },
  {
    id: 'casino',
    title: 'Casino du Temps (CGI, expérience utilisateur)',
    path: '/casino',
    where: 'Menu « Activités » : Casino du Temps',
    how: 'Gagnez des jetons en lisant les œuvres, puis jouez-les à la Roue du Destin, au Vrai ou Bluff ou aux Cartes Chrono. Les jetons ne s’achètent pas et ne valent rien.',
    value:
      'Apprendre en jouant : chaque jeu mène à une œuvre ou à une visite guidée adaptée à vos centres d’intérêt.',
    ai: 'La Roue et le plan de visite utilisent un algorithme de recommandation aux probabilités affichées ; Fortuna, la croupière, invente les bluffs du Vrai ou Bluff.',
    dossier: { label: 'Dossier CGI et références casino', href: doc('docs/jury/cgi-casino.md') },
  },
  {
    id: 'argus',
    title: 'Argus, le détective (CESI)',
    path: '/argus',
    where: 'Menu « Activités » : Argus, le détective',
    how: 'Répondez à ses questions : en 5 à 8 réponses, il estime si vous êtes une IA et argumente son verdict.',
    value: 'Un jeu d’enquête qui sensibilise à la détection des textes générés.',
    ai: 'Analyse de la saisie (style, rythme de frappe, contradictions) et dialogue mené par un modèle de langage, avec un mode simulé hors ligne.',
    dossier: {
      label: 'Stratégie de détection et procès-verbaux',
      href: doc('docs/detective/strategie.md'),
    },
  },
  {
    id: 'litha',
    title: 'Loader café Litha (paquet npm)',
    path: '/cafe-litha',
    where: 'Menu « Activités » : Café Litha',
    how: 'Observez le loader pendant les attentes (chargement de la visite 3D, réponses de l’IA) et testez-le en direct.',
    value: 'Rendre l’attente agréable et lisible, avec une alternative sans animation.',
    ai: 'Aucune : composant publié comme paquet réutilisable, litha-coffee-machine-loader.',
    dossier: { label: 'README du paquet', href: doc('packages/litha-coffee-loader/README.md') },
  },
  {
    id: 'mcp',
    title: 'Serveur MCP du musée',
    path: '/livre-dor',
    where: 'Menu « Livre d’or » : souvenirs proposés par les assistants',
    how: 'Branchez un assistant compatible MCP sur l’adresse /mcp de ce site : il cherche des œuvres, planifie une visite et propose un souvenir au livre d’or. Le jeton d’écriture est remis au jury avec le rendu, jamais publié ; sans lui, les outils de lecture fonctionnent.',
    value: 'Ouvrir les collections aux assistants et aux outils des visiteurs.',
    ai: 'Les outils MCP partagent la recherche, le planificateur et les jeux du site ; entrées validées, écriture protégée par jeton et confirmation.',
    endpoint: '/mcp',
    dossier: { label: 'Guide de connexion MCP', href: doc('docs/mcp/README.md') },
  },
  {
    id: 'tps',
    title: 'Toyota TPS (amélioration continue)',
    path: `${REPOSITORY_URL}/actions/workflows/appeler-tps-challenge.yml`,
    where: 'Dépôt GitHub : runs « TPS Challenge » à chaque push',
    how: 'Le dépôt contient le journal des améliorations (kaizen) et la chaîne de vérification automatique.',
    value:
      'Un projet qui s’améliore à chaque passe : zéro défaut visé, tests et audits à chaque étape.',
    ai: 'Aucune IA dans la chaîne : ESLint (poka-yoke), Vitest et SonarCloud arrêtent la ligne au premier défaut (jidoka).',
    dossier: { label: 'Journal Kaizen', href: doc('docs/kaizen.md') },
  },
];
