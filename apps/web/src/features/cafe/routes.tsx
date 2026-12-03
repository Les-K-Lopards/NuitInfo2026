import type { RouteObject } from 'react-router';
import { lazyPage } from '../../app/lazyPage';

export const routes: RouteObject[] = [
  { path: 'cafe-litha', lazy: lazyPage(() => import('./pages/CafePage')) },
];
