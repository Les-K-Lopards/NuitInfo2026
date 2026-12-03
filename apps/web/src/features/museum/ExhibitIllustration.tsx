import { useMemo } from 'react';
import styles from './ExhibitIllustration.module.css';
import {
  buildIllustration,
  ILLUSTRATION_HEIGHT,
  ILLUSTRATION_WIDTH,
  type Shape,
} from './illustration';

export type ExhibitIllustrationProps = Readonly<{
  exhibitId: string;
  motif: string;
  /** Texte alternatif de l'œuvre ; vide = image purement décorative. */
  alt: string;
  /** Souvenir fragile (pas encore visité) : image légèrement désaturée. */
  fragile?: boolean;
  className?: string;
}>;

const TONE_CLASSES = [styles.tone0, styles.tone1, styles.tone2, styles.tone3];

function ShapeElement({ shape }: Readonly<{ shape: Shape }>) {
  const className = TONE_CLASSES[shape.tone];
  if (shape.kind === 'circle') {
    return (
      <circle
        className={`${className} ${shape.filled ? styles.filled : styles.stroked}`}
        cx={shape.cx}
        cy={shape.cy}
        r={shape.r}
        opacity={shape.opacity}
      />
    );
  }
  return (
    <path
      className={`${className} ${styles.stroked}`}
      d={shape.d}
      strokeWidth={shape.width}
      opacity={shape.opacity}
    />
  );
}

/** Illustration SVG générative d'une œuvre (déterministe : même œuvre, même image). */
export function ExhibitIllustration({
  exhibitId,
  motif,
  alt,
  fragile = false,
  className,
}: ExhibitIllustrationProps) {
  const illustration = useMemo(() => buildIllustration(exhibitId, motif), [exhibitId, motif]);
  const decorative = alt.trim() === '';
  const classes = [styles.illustration, fragile ? styles.fragile : undefined, className]
    .filter(Boolean)
    .join(' ');
  return (
    <svg
      className={classes}
      viewBox={`0 0 ${ILLUSTRATION_WIDTH} ${ILLUSTRATION_HEIGHT}`}
      preserveAspectRatio="xMidYMid slice"
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : alt}
      aria-hidden={decorative ? true : undefined}
      focusable="false"
      data-family={illustration.family}
    >
      <rect className={styles.background} width={ILLUSTRATION_WIDTH} height={ILLUSTRATION_HEIGHT} />
      {illustration.shapes.map((shape) => (
        <ShapeElement key={shape.id} shape={shape} />
      ))}
    </svg>
  );
}
