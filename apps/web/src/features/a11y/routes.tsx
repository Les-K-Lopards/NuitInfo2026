import type { RouteObject } from 'react-router';
import { lazyPage } from '../../app/lazyPage';

export const routes: RouteObject[] = [
  { path: 'accessibilite', lazy: lazyPage(() => import('./pages/AccessibilityPage')) },
];
