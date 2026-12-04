export interface NavItem {
  to: string;
  label: string;
  /** Autres adresses qui appartiennent à la même rubrique (le lien reste « page courante »). */
  sections?: readonly string[];
}

/** Navigation principale : quatre rubriques, nommées par ce qu'on y trouve. */
export const MAIN_NAV: readonly NavItem[] = [
  {
    to: '/salles',
    label: 'Le musée',
    sections: ['/oeuvres', '/frise', '/visites', '/visite', '/expositions', '/recherche'],
  },
  { to: '/visite-3d', label: 'Visite 3D' },
  { to: '/activites', label: 'Activités', sections: ['/casino', '/argus', '/cafe-litha'] },
  { to: '/livre-dor', label: 'Livre d’or' },
];

/** Liens du pied de page : outils, réglages et informations. */
export const FOOTER_NAV: readonly NavItem[] = [
  { to: '/recherche', label: 'Rechercher une œuvre' },
  { to: '/frise', label: 'Frise 2006 → 2046' },
  { to: '/accessibilite', label: 'Accessibilité et réglages' },
  { to: '/profil', label: 'Ma progression' },
  { to: '/credits', label: 'Crédits et licences' },
  { to: '/jury', label: 'Espace jury' },
];

export const REPOSITORY_URL = 'https://github.com/Les-K-Lopards/NuitInfo2026';

/** Vrai si `pathname` est `base` ou l'une de ses sous-pages (`/salles/espace` pour `/salles`). */
function isWithin(pathname: string, base: string): boolean {
  return pathname === base || pathname.startsWith(`${base}/`);
}

/** Rubrique du menu à laquelle appartient la page affichée. */
export function isCurrentSection(pathname: string, item: NavItem): boolean {
  return [item.to, ...(item.sections ?? [])].some((base) => isWithin(pathname, base));
}
