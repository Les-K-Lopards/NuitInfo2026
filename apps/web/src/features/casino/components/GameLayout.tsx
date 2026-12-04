import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { PageHeading } from '../../../design';
import { SoundToggle } from './SoundToggle';
import styles from './GameLayout.module.css';

interface GameLayoutProps {
  title: string;
  /** Ce qu'on fait dans ce jeu, en quelques phrases. */
  intro: ReactNode;
  children: ReactNode;
}

/** Gabarit commun aux jeux du casino : titre, règle en clair, sons, le jeu, puis le chemin du retour. */
export function GameLayout({ title, intro, children }: Readonly<GameLayoutProps>) {
  return (
    <section aria-labelledby="titre-page" className={styles.page}>
      <PageHeading id="titre-page">{title}</PageHeading>
      <p className={styles.lead}>{intro}</p>
      <p className={styles.tools}>
        <SoundToggle />
      </p>
      {children}
      <nav aria-label="Autres jeux" className={styles.back}>
        <Link to="/casino">Retour au Casino du Temps</Link>
        <Link to="/activites">Toutes les activités</Link>
      </nav>
    </section>
  );
}
