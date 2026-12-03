import { visuallyHiddenClassName } from './VisuallyHidden';

export type LiveRegionProps = Readonly<{
  /** Message à annoncer ; changer le texte déclenche une nouvelle annonce. */
  message: string;
  /** `polite` attend la fin de la lecture en cours ; `assertive` coupe (erreurs seulement). */
  politeness?: 'polite' | 'assertive';
  /** Visible à l'écran (résultat de roue, score…) ou réservé aux lecteurs d'écran. */
  visible?: boolean;
  className?: string;
}>;

/**
 * Zone d'annonce pour les lecteurs d'écran (résultats de la roue, des jeux, du chat, des recherches).
 * Montez-la dès l'affichage de la page, vide, puis changez `message` : une région créée
 * en même temps que son texte n'est pas toujours annoncée.
 */
export function LiveRegion({
  message,
  politeness = 'polite',
  visible = false,
  className,
}: LiveRegionProps) {
  const classes = [visible ? undefined : visuallyHiddenClassName, className]
    .filter(Boolean)
    .join(' ');
  return (
    <div
      role={politeness === 'assertive' ? 'alert' : 'status'}
      aria-live={politeness}
      aria-atomic="true"
      className={classes || undefined}
    >
      {message}
    </div>
  );
}
