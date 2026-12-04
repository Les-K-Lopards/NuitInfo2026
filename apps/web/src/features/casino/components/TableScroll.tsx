import type { ReactNode } from 'react';
import panels from './WheelPanels.module.css';

interface TableScrollProps {
  /** Nom de la zone pour les lecteurs d'écran (reprend la légende du tableau). */
  label: string;
  children: ReactNode;
}

/**
 * Zone défilable horizontalement pour un tableau large (texte agrandi, zoom 200 %) :
 * la page ne déborde pas, et la zone se fait défiler au clavier.
 */
export function TableScroll({ label, children }: Readonly<TableScrollProps>) {
  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- une zone défilable doit être atteignable au clavier (WCAG 2.1.1)
    <div className={panels.scroll} role="region" aria-label={label} tabIndex={0}>
      {children}
    </div>
  );
}
