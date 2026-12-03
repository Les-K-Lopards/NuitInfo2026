import { Link } from 'react-router';
import { ExternalLink } from '../../design/ExternalLink';
import { APP_NAME } from '../../lib/usePageTitle';
import { FOOTER_NAV, REPOSITORY_URL } from './navigation';
import styles from './SiteFooter.module.css';

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <nav aria-label="Liens du pied de page">
          <ul className={styles.links}>
            {FOOTER_NAV.map((item) => (
              <li key={item.to}>
                <Link to={item.to}>
                  <span aria-hidden="true">{item.icon}</span> {item.label}
                </Link>
              </li>
            ))}
            <li>
              <ExternalLink href={REPOSITORY_URL}>Code source (MIT)</ExternalLink>
            </li>
          </ul>
        </nav>
        <p className={styles.note}>
          {APP_NAME} · Nuit de l’Info 2026 · Les K-Lopards. Jetons de mémoire sans valeur : aucun
          argent réel, rien à acheter. Aucun compte ni traceur : vos réglages restent dans votre
          navigateur. Visiter comporte des risques : curiosité, émerveillement, envie de construire
          l’avenir.
        </p>
      </div>
    </footer>
  );
}
