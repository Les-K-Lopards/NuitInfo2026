import type { RouteObject } from 'react-router';
import { lazyPage } from '../../app/lazyPage';

export const routes: RouteObject[] = [
  { path: 'argus', lazy: lazyPage(() => import('./pages/ArgusPage')) },
];
