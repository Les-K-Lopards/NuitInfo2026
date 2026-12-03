import { Hono } from 'hono';
import type { AppEnv } from '../../env';

/** Routes /api/detective : branchées par createApp(), implémentées par le propriétaire de la feature. */
export const detectiveRoutes = new Hono<AppEnv>();
