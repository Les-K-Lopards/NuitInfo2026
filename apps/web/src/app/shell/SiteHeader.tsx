import { Link } from 'react-router';
import { APP_NAME } from '../../lib/usePageTitle';
import { MainNav } from './MainNav';
import styles from './SiteHeader.module.css';

/** En-tête : le nom du musée (retour à l'accueil), les quatre rubriques, l'accès aux réglages. */
export function SiteHeader() {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link to="/" className={styles.brand}>
          <span className={styles.mark} aria-hidden="true">
            M
          </span>
          <span className={styles.name}>
            {APP_NAME}
            <span className={styles.tagline}>Musée des réussites, 2006 → 2046</span>
          </span>
        </Link>
        <MainNav />
        <Link to="/accessibilite" className={styles.settings}>
          Accessibilité
        </Link>
      </div>
    </header>
  );
}
