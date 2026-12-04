import { Link } from 'react-router';
import styles from './pages/pages.module.css';

export interface Crumb {
  to: string;
  label: string;
}

/** Fil d'Ariane : liens vers les niveaux supérieurs, puis la page courante. */
export function Breadcrumb({
  trail,
  current,
}: Readonly<{ trail: readonly Crumb[]; current: string }>) {
  return (
    <nav aria-label="Fil d’Ariane" className={styles.breadcrumb}>
      <ol>
        {trail.map((crumb) => (
          <li key={crumb.to}>
            <Link to={crumb.to}>{crumb.label}</Link>
          </li>
        ))}
        <li aria-current="page">{current}</li>
      </ol>
    </nav>
  );
}

export const HOME_CRUMB: Crumb = { to: '/', label: 'Accueil' };
export const MUSEUM_CRUMB: Crumb = { to: '/salles', label: 'Le musée' };
