/** Boissons proposées par la machine. */
export type CoffeeDrink = 'espresso' | 'lungo' | 'cappuccino' | 'latte';

/** `auto` suit `prefers-reduced-motion`, `always` force les étapes statiques, `never` garde l'animation. */
export type ReducedMotionSetting = 'auto' | 'always' | 'never';

/** Pourquoi la modale s'est fermée. */
export type CloseReason = 'complete' | 'cancel' | 'api';

export interface CoffeeLoaderMessages {
  /** Titre de la modale, aussi nom accessible de la barre de progression. */
  title: string;
  /** Messages d'étape : répartis sur 0→100 % en mode déterminé, affichés en boucle en mode indéterminé. */
  steps: readonly string[];
  /** Message final de `complete()`. */
  done: string;
  /** Libellé du bouton d'annulation (seulement si `dismissible`). */
  cancel: string;
  /** Texte de la progression ; `{percent}` est remplacé par la valeur. */
  progress: string;
  /** Texte de la progression en mode indéterminé. */
  indeterminate: string;
}

/** Couleurs et formes, appliquées en propriétés CSS personnalisées `--lcl-*`. */
export interface CoffeeLoaderTheme {
  /** Carrosserie de la machine (vert Litha). */
  primary: string;
  /** Pièces sombres et texte principal. */
  ink: string;
  /** Accent doux (vert sauge Litha). */
  accent: string;
  /** Voyant et reflets (jaune Litha). */
  highlight: string;
  /** Café. */
  coffee: string;
  /** Crème du café. */
  crema: string;
  /** Lait et mousse. */
  milk: string;
  /** Fond de la carte. */
  surface: string;
  /** Texte de la carte. */
  text: string;
  /** Rayon des angles de la carte. */
  radius: string;
  /** Police de la carte. */
  font: string;
}

export interface CoffeeLoaderOptions {
  /** Messages (fusionnés avec les messages français par défaut). */
  messages?: Partial<CoffeeLoaderMessages>;
  /** Thème (fusionné avec les couleurs Litha Espresso). */
  theme?: Partial<CoffeeLoaderTheme>;
  /** Progression initiale 0–100 ; absente ⇒ mode indéterminé. */
  progress?: number;
  /** Boisson préparée. Par défaut `espresso`. */
  drink?: CoffeeDrink;
  /** Échap et bouton « Annuler » ferment la modale. Par défaut `false`. */
  dismissible?: boolean;
  /** Carillon synthétisé à « Votre café est prêt ! ». Coupé par défaut (`false`). */
  sound?: boolean;
  /** Gestion du mouvement réduit. Par défaut `auto`. */
  reducedMotion?: ReducedMotionSetting;
  /** Élément qui accueille la modale. Par défaut `document.body`. */
  container?: HTMLElement;
  /**
   * Affiche la carte dans le flux de `container`, sans modale ni déplacement du focus
   * (aperçu, bac à sable, zone de chargement locale). Par défaut `false`.
   */
  inline?: boolean;
  /** Délai (ms) entre « Votre café est prêt ! » et la fermeture. Par défaut 1200. */
  completeDelay?: number;
  /** Délai minimal (ms) entre deux annonces au lecteur d'écran. Par défaut 2000. */
  announceInterval?: number;
  /** Rotation (ms) des messages en mode indéterminé. Par défaut 3000. */
  messageInterval?: number;
}

export interface CoffeeLoaderEventMap {
  open: CustomEvent<null>;
  progress: CustomEvent<{ value: number }>;
  complete: CustomEvent<null>;
  cancel: CustomEvent<null>;
  close: CustomEvent<{ reason: CloseReason }>;
}

export type CoffeeLoaderEventType = keyof CoffeeLoaderEventMap;
