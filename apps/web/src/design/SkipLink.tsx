import styles from './SkipLink.module.css';

export const MAIN_CONTENT_ID = 'contenu';

export type SkipLinkProps = Readonly<{
  targetId?: string;
  children?: string;
}>;

/** Premier élément focalisable de la page : saute l'en-tête et la navigation. */
export function SkipLink({
  targetId = MAIN_CONTENT_ID,
  children = 'Aller au contenu',
}: SkipLinkProps) {
  return (
    <a className={styles.skipLink} href={`#${targetId}`}>
      {children}
    </a>
  );
}
