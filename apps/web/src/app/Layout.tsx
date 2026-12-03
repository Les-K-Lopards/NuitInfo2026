import { Outlet } from 'react-router';
import { MAIN_CONTENT_ID, SkipLink } from '../design/SkipLink';
import { useApplyA11yPreferences } from '../features/a11y/store';
import { CasinoEasterEggs } from '../features/casino/components/CasinoEasterEggs';
import styles from './Layout.module.css';
import { SiteFooter } from './shell/SiteFooter';
import { SiteHeader } from './shell/SiteHeader';

/** Gabarit commun : lien d'évitement, en-tête (navigation, jetons, réglages), contenu, pied de page. */
export function Layout() {
  useApplyA11yPreferences();
  return (
    <div className={styles.page}>
      <SkipLink />
      <SiteHeader />
      <main id={MAIN_CONTENT_ID} tabIndex={-1} className={styles.main}>
        <Outlet />
      </main>
      <SiteFooter />
      <CasinoEasterEggs />
    </div>
  );
}
