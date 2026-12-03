import { Link } from 'react-router';
import { useCasinoStore } from '../../features/casino/store';
import styles from './SiteHeader.module.css';

const formatter = new Intl.NumberFormat('fr-FR');

/** Solde de jetons de mémoire (sans valeur, non achetables), lien vers le Casino du Temps. */
export function TokenBalance() {
  const balance = useCasinoStore((state) => state.balance);
  return (
    <Link to="/casino" className={styles.tokens}>
      <span aria-hidden="true">🪙</span>
      <span>
        {formatter.format(balance)} <span className={styles.tokensLabel}>jetons de mémoire</span>
      </span>
    </Link>
  );
}
