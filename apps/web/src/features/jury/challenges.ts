export interface JuryChallenge {
  id: string;
  title: string;
  path: string;
  where: string;
  how: string;
  value: string;
  ai: string;
}

/** Les cinq défis de la Nuit de l'Info 2026 et leur emplacement dans l'application. */
export const JURY_CHALLENGES: readonly JuryChallenge[] = [
  {
    id: 'casino',
    title: 'Casino du Temps (CGI, expérience utilisateur)',
    path: '/casino',
    where: 'Casino du Temps',
    how: 'Gagnez des jetons de mémoire en lisant les œuvres, puis jouez-les à la Roue du Destin, au Vrai ou Bluff ou aux Cartes du temps. Les jetons ne s’achètent pas et ne valent rien.',
    value: 'Apprendre en jouant : chaque jeu mène à une œuvre ou à une visite guidée adaptée à vos centres d’intérêt.',
    ai: 'La Roue et le plan de visite utilisent un algorithme de recommandation aux probabilités affichées ; Fortuna, le croupier, génère les cartes du Vrai ou Bluff.',
  },
  {
    id: 'argus',
    title: 'Argus, le détective (CESI)',
    path: '/argus',
    where: 'Argus, le détective',
    how: 'Répondez à ses questions : il estime si vous êtes une IA et argumente son verdict.',
    value: 'Un jeu d’enquête qui sensibilise à la détection des textes générés.',
    ai: 'Analyse de la saisie (style, rythme de frappe, contradictions) et dialogue mené par un modèle de langage, avec un mode simulé hors ligne.',
  },
  {
    id: 'litha',
    title: 'Loader café Litha (paquet npm)',
    path: '/cafe-litha',
    where: 'Café Litha',
    how: 'Observez le loader pendant les attentes (chargement des œuvres, réponses de l’IA) et testez-le en direct.',
    value: 'Rendre l’attente agréable et lisible, avec une alternative sans animation.',
    ai: 'Aucune : composant publié comme paquet réutilisable.',
  },
  {
    id: 'mcp',
    title: 'Serveur MCP du musée',
    path: '/credits',
    where: 'Crédits et références techniques',
    how: 'Un assistant compatible MCP interroge le musée (recherche d’œuvres, plan de visite) par l’adresse /mcp du serveur.',
    value: 'Ouvrir les collections aux assistants et aux outils des visiteurs.',
    ai: 'Les outils MCP exposent la recherche et le planificateur de visites ; les entrées et sorties sont validées.',
  },
  {
    id: 'tps',
    title: 'Toyota TPS (amélioration continue)',
    path: '/accessibilite',
    where: 'Accessibilité et réglages',
    how: 'Le dépôt contient le journal des améliorations (kaizen) et la chaîne de vérification automatique.',
    value: 'Un projet qui s’améliore à chaque passe : zéro défaut visé, tests et audits à chaque étape.',
    ai: 'Des agents de relecture indépendants vérifient chaque unité avant intégration.',
  },
];
