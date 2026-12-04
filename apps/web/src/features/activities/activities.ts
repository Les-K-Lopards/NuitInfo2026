export interface ActivityLink {
  to: string;
  label: string;
  text: string;
}

export interface Activity {
  id: 'casino' | 'argus' | 'cafe';
  title: string;
  to: string;
  /** Ce qu'on y fait, en une phrase. */
  summary: string;
  /** Libellé du bouton : l'action qui attend le visiteur. */
  action: string;
  /** Jeux ou étapes de l'activité, quand il y en a plusieurs. */
  parts?: readonly ActivityLink[];
}

/** Les trois activités du musée, dans l'ordre du menu « Activités ». */
export const ACTIVITIES: readonly Activity[] = [
  {
    id: 'casino',
    title: 'Casino du Temps',
    to: '/casino',
    summary:
      'Trois jeux pour découvrir les œuvres autrement. On y mise des jetons gagnés en lisant les cartels : ils ne s’achètent pas et ne valent rien.',
    action: 'Entrer au casino',
    parts: [
      {
        to: '/casino/roue',
        label: 'Roue du Destin',
        text: 'la roue choisit une salle selon vos goûts et compose une visite pour vous.',
      },
      {
        to: '/casino/vrai-ou-bluff',
        label: 'Vrai ou Bluff',
        text: 'un fait réel ou une invention de Fortuna, la croupière ? Misez selon votre confiance.',
      },
      {
        to: '/casino/cartes',
        label: 'Cartes Chrono',
        text: 'ouvrez des paquets de cartes d’œuvres et complétez chaque salle.',
      },
    ],
  },
  {
    id: 'argus',
    title: 'Argus, le détective',
    to: '/argus',
    summary:
      'Répondez à cinq à huit questions : Argus devine si vous êtes un humain ou une IA, puis explique son verdict.',
    action: 'Répondre à Argus',
  },
  {
    id: 'cafe',
    title: 'Café Litha',
    to: '/cafe-litha',
    summary:
      'La machine à café qui accompagne les chargements du site. Essayez-la et réglez-la vous-même.',
    action: 'Essayer la machine à café',
  },
];
