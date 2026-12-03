import type { RouteObject } from 'react-router';
import { lazyPage } from '../../app/lazyPage';

export const routes: RouteObject[] = [
  { path: 'livre-dor', lazy: lazyPage(() => import('./pages/GuestbookPage')) },
];
