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
                <Link to={item.to}>{item.label}</Link>
              </li>
            ))}
            <li>
              <ExternalLink href={REPOSITORY_URL}>Code source (MIT)</ExternalLink>
            </li>
          </ul>
        </nav>
        <div className={styles.notes}>
          <p>
            {APP_NAME}, projet de la Nuit de l’Info 2026, équipe Les K-Lopards. Les jetons des
            activités ne valent rien et ne s’achètent pas. Aucun compte ni traceur : vos réglages
            restent dans votre navigateur.
          </p>
          <p>
            Visiter comporte des risques : curiosité, émerveillement, envie de construire l’avenir.
          </p>
        </div>
      </div>
    </footer>
  );
}
