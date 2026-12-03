import type { ReactNode } from 'react';
import styles from './Card.module.css';

export type HeadingLevel = 2 | 3 | 4;

export type CardProps = Readonly<{
  title?: ReactNode;
  headingLevel?: HeadingLevel;
  /** Surtitre court (salle, année…) affiché au-dessus du titre. */
  eyebrow?: ReactNode;
  footer?: ReactNode;
  /** Visuel décoratif ou illustratif placé en tête de carte. */
  media?: ReactNode;
  children?: ReactNode;
  /** `article` pour un contenu autonome (une œuvre), `section` ou `div` sinon. */
  as?: 'article' | 'section' | 'div';
  /** Effet de survol quand la carte contient un lien principal. */
  interactive?: boolean;
  className?: string;
}>;

export function Card({
  title,
  headingLevel = 2,
  eyebrow,
  footer,
  media,
  children,
  as: Element = 'article',
  interactive = false,
  className,
}: CardProps) {
  const Heading = `h${headingLevel}` as const;
  const classes = [styles.card, interactive ? styles.interactive : undefined, className]
    .filter(Boolean)
    .join(' ');
  return (
    <Element className={classes}>
      {media === undefined ? null : <div className={styles.media}>{media}</div>}
      <div className={styles.body}>
        {eyebrow === undefined ? null : <p className={styles.eyebrow}>{eyebrow}</p>}
        {title === undefined ? null : <Heading className={styles.title}>{title}</Heading>}
        {children}
      </div>
      {footer === undefined ? null : <div className={styles.footer}>{footer}</div>}
    </Element>
  );
}
