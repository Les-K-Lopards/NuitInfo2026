import type { RouteObject } from 'react-router';
import { routes as a11yRoutes } from '../features/a11y/routes';
import { routes as activitiesRoutes } from '../features/activities/routes';
import { routes as cafeRoutes } from '../features/cafe/routes';
import { routes as casinoRoutes } from '../features/casino/routes';
import { routes as detectiveRoutes } from '../features/detective/routes';
import { routes as juryRoutes } from '../features/jury/routes';
import { routes as memoriesRoutes } from '../features/memories/routes';
import { routes as museumRoutes } from '../features/museum/routes';
import { routes as museum3dRoutes } from '../features/museum3d/routes';
import { Layout } from './Layout';

/** Registre des routes : chaque feature expose les siennes (docs/contrats.md §5). La 404 `*` vient du casino, en dernier. */
export const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    children: [
      ...museumRoutes,
      ...a11yRoutes,
      ...juryRoutes,
      ...museum3dRoutes,
      ...activitiesRoutes,
      ...detectiveRoutes,
      ...cafeRoutes,
      ...memoriesRoutes,
      ...casinoRoutes,
    ],
  },
];
