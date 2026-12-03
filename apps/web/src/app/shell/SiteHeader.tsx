import { Link } from 'react-router';
import { APP_NAME } from '../../lib/usePageTitle';
import { MainNav } from './MainNav';
import styles from './SiteHeader.module.css';
import { TokenBalance } from './TokenBalance';

export function SiteHeader() {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link to="/" className={styles.brand}>
          <span className={styles.logo} aria-hidden="true">
            ✦
          </span>
          <span>
            {APP_NAME}
            <span className={styles.tagline}>Musée des souvenirs du futur</span>
          </span>
        </Link>
        <MainNav />
        <div className={styles.tools}>
          <TokenBalance />
          <Link to="/accessibilite" className={styles.settings}>
            <span aria-hidden="true">♿</span> Réglages
          </Link>
        </div>
      </div>
    </header>
  );
}
