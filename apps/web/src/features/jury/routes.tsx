import type { RouteObject } from 'react-router';
import { lazyPage } from '../../app/lazyPage';

export const routes: RouteObject[] = [
  { path: 'jury', lazy: lazyPage(() => import('./pages/JuryPage')) },
];
