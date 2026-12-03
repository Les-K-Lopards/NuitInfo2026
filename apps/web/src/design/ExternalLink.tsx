import type { ReactNode } from 'react';
import { VisuallyHidden } from './VisuallyHidden';

/** Lien vers un autre site, ouvert dans un nouvel onglet (annoncé aux lecteurs d'écran). */
export function ExternalLink({ href, children }: Readonly<{ href: string; children: ReactNode }>) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <VisuallyHidden> (nouvel onglet)</VisuallyHidden>
    </a>
  );
}
