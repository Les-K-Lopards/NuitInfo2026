import { useId, useState } from 'react';
import { Link, useLocation } from 'react-router';
import styles from './MainNav.module.css';
import { isCurrentSection, MAIN_NAV } from './navigation';

/** Navigation principale (4 rubriques) ; sur petit écran, repliée derrière un bouton « Menu ». */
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
        Menu
      </button>
      <ul id={listId} className={styles.list} data-open={open}>
        {MAIN_NAV.map((item) => {
          let current: 'page' | 'true' | undefined;
          if (pathname === item.to) {
            current = 'page';
          } else if (isCurrentSection(pathname, item)) {
            current = 'true';
          }
          return (
            <li key={item.to}>
              <Link to={item.to} className={styles.link} aria-current={current}>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
