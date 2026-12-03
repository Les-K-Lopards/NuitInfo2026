import type { RouteObject } from 'react-router';
import { lazyPage } from '../../app/lazyPage';

export const routes: RouteObject[] = [
  { path: 'visite-3d', lazy: lazyPage(() => import('./pages/Museum3dPage')) },
];
