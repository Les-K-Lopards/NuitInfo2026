import { useEffect, useRef, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { usePageTitle } from '../lib/usePageTitle';
import styles from './PageHeading.module.css';

export type PageHeadingProps = Readonly<{
  children: ReactNode;
  /** Titre de l'onglet du navigateur (par défaut le texte du titre s'il s'agit d'une chaîne). */
  documentTitle?: string;
  /** Surtitre affiché au-dessus du titre. */
  eyebrow?: ReactNode;
  className?: string;
  /** Identifiant du `h1` (pour un `aria-labelledby`). */
  id?: string;
}>;

/**
 * Titre principal (`h1`) de chaque page. À chaque changement de route, il reçoit le focus :
 * le lecteur d'écran annonce la nouvelle page et la tabulation repart du contenu.
 * Au premier chargement, le focus reste au début du document (lien d'évitement).
 * Un simple changement de paramètres (`?q=…` d'une recherche) ne déplace pas le focus.
 */
export function PageHeading({ children, documentTitle, eyebrow, className, id }: PageHeadingProps) {
  const ref = useRef<HTMLHeadingElement>(null);
  const { key, pathname } = useLocation();
  const skipFocus = useRef(key === 'default');
  usePageTitle(documentTitle ?? (typeof children === 'string' ? children : undefined));

  useEffect(() => {
    if (skipFocus.current) {
      skipFocus.current = false;
      return;
    }
    ref.current?.focus();
  }, [pathname]);

  return (
    <header className={[styles.header, className].filter(Boolean).join(' ')}>
      {eyebrow === undefined ? null : <p className={styles.eyebrow}>{eyebrow}</p>}
      <h1 ref={ref} id={id} tabIndex={-1} className={styles.title}>
        {children}
      </h1>
    </header>
  );
}
