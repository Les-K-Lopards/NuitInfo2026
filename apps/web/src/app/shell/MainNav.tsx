import { useId, useState } from 'react';
import { NavLink, useLocation } from 'react-router';
import styles from './MainNav.module.css';
import { MAIN_NAV } from './navigation';

/** Navigation principale ; sur petit écran, repliée derrière un bouton « Menu ». */
export function MainNav() {
  const listId = useId();
  const { pathname } = useLocation();
  /** Le menu se referme de lui-même quand la page change : il n'est ouvert que pour la page où on l'a ouvert. */
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const open = openedOn === pathname;

  return (
    <nav aria-label="Navigation principale" className={styles.nav}>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpenedOn(open ? null : pathname)}
      >
        <span aria-hidden="true">{open ? '✕' : '☰'}</span> Menu
      </button>
      <ul id={listId} className={styles.list} data-open={open}>
        {MAIN_NAV.map((item) => (
          <li key={item.to}>
            <NavLink to={item.to} end={item.end} className={styles.link}>
              <span aria-hidden="true">{item.icon}</span>
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
