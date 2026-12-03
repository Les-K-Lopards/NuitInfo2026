import type { ReactNode } from 'react';
import styles from './Tag.module.css';

export type TagTone = 'neutral' | 'accent' | 'archive' | 'future' | 'success' | 'danger';

export type TagProps = Readonly<{
  children: ReactNode;
  tone?: TagTone;
  /** Pictogramme décoratif ; le sens est toujours porté par le texte, jamais par la couleur seule. */
  icon?: string;
}>;

export function Tag({ children, tone = 'neutral', icon }: TagProps) {
  return (
    <span className={`${styles.tag} ${styles[tone]}`}>
      {icon === undefined ? null : <span aria-hidden="true">{icon}</span>}
      {children}
    </span>
  );
}
