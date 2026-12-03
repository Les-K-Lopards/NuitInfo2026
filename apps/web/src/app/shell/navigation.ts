export interface NavItem {
  to: string;
  label: string;
  /** Pictogramme décoratif (masqué aux lecteurs d'écran). */
  icon: string;
  /** Seule la route exacte active le lien (l'accueil). */
  end?: boolean;
}

/** Navigation principale : un pilier du musée par entrée. */
export const MAIN_NAV: readonly NavItem[] = [
  { to: '/', label: 'Hall', icon: '🏛️', end: true },
  { to: '/salles', label: 'Salles', icon: '🚪' },
  { to: '/frise', label: 'Frise 2006→2046', icon: '⏳' },
  { to: '/visites', label: 'Visites guidées', icon: '🧭' },
  { to: '/visite-3d', label: 'Visite 3D', icon: '🧊' },
  { to: '/casino', label: 'Casino du Temps', icon: '🎰' },
  { to: '/argus', label: 'Argus', icon: '🕵️' },
  { to: '/cafe-litha', label: 'Café Litha', icon: '☕' },
  { to: '/livre-dor', label: 'Livre d’or', icon: '🖋️' },
];

/** Liens du pied de page (la page jury reste discrète). */
export const FOOTER_NAV: readonly NavItem[] = [
  { to: '/recherche', label: 'Rechercher une œuvre', icon: '🔎' },
  { to: '/profil', label: 'Mon profil', icon: '👤' },
  { to: '/accessibilite', label: 'Accessibilité et réglages', icon: '♿' },
  { to: '/credits', label: 'Crédits et licences', icon: '📜' },
  { to: '/jury', label: 'Espace jury', icon: '⚖️' },
];

export const REPOSITORY_URL = 'https://github.com/Les-K-Lopards/NuitInfo2026';
