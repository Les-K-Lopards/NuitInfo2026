import { NavLink, Outlet } from 'react-router';

const links = [
  { to: '/', label: 'Hall' },
  { to: '/salles', label: 'Salles' },
  { to: '/frise', label: 'Frise' },
  { to: '/casino', label: 'Casino du Temps' },
  { to: '/argus', label: 'Argus' },
  { to: '/livre-dor', label: 'Livre d’or' },
  { to: '/accessibilite', label: 'Accessibilité' },
];

export function Layout() {
  return (
    <>
      <a href="#contenu" className="skip-link">
        Aller au contenu
      </a>
      <header>
        <p>Mnémosyne, le Musée des souvenirs du futur</p>
        <nav aria-label="Navigation principale">
          <ul>
            {links.map((link) => (
              <li key={link.to}>
                <NavLink to={link.to} end={link.to === '/'}>
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main id="contenu" tabIndex={-1}>
        <Outlet />
      </main>
      <footer>
        <p>Nuit de l’Info 2026, équipe Les K-Lopards.</p>
      </footer>
    </>
  );
}
