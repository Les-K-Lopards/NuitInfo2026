import type { ReactNode } from 'react';
import styles from './VisuallyHidden.module.css';

export type VisuallyHiddenProps = Readonly<{
  children: ReactNode;
  /** `div` pour un bloc (titre de section invisible par exemple), `span` sinon. */
  as?: 'span' | 'div';
}>;

/** Texte lu par les lecteurs d'écran mais invisible à l'écran. */
export function VisuallyHidden({ children, as: Element = 'span' }: VisuallyHiddenProps) {
  return <Element className={styles.visuallyHidden}>{children}</Element>;
}

export const visuallyHiddenClassName = styles.visuallyHidden;
