import type { RouteObject } from 'react-router';
import { lazyPage } from '../../app/lazyPage';

export const routes: RouteObject[] = [
  { index: true, lazy: lazyPage(() => import('./pages/HallPage')) },
  { path: 'salles', lazy: lazyPage(() => import('./pages/RoomsPage')) },
  { path: 'salles/:roomId', lazy: lazyPage(() => import('./pages/RoomPage')) },
  { path: 'oeuvres/:exhibitId', lazy: lazyPage(() => import('./pages/ExhibitPage')) },
  { path: 'frise', lazy: lazyPage(() => import('./pages/TimelinePage')) },
  { path: 'visites', lazy: lazyPage(() => import('./pages/ToursPage')) },
  { path: 'visite', lazy: lazyPage(() => import('./pages/TourPage')) },
  { path: 'expositions/:id', lazy: lazyPage(() => import('./pages/ExhibitionPage')) },
  { path: 'recherche', lazy: lazyPage(() => import('./pages/SearchPage')) },
  { path: 'profil', lazy: lazyPage(() => import('./pages/ProfilePage')) },
  { path: 'credits', lazy: lazyPage(() => import('./pages/CreditsPage')) },
];
