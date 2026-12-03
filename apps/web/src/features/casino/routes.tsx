import type { RouteObject } from 'react-router';
import { lazyPage } from '../../app/lazyPage';

export const routes: RouteObject[] = [
  { path: 'casino', lazy: lazyPage(() => import('./pages/CasinoPage')) },
  { path: 'casino/roue', lazy: lazyPage(() => import('./pages/WheelPage')) },
  { path: 'casino/vrai-ou-bluff', lazy: lazyPage(() => import('./pages/BluffPage')) },
  { path: 'casino/cartes', lazy: lazyPage(() => import('./pages/CardsPage')) },
  { path: '*', lazy: lazyPage(() => import('./pages/NotFoundPage')) },
];
