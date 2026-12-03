import { Hono } from 'hono';
import type { AppEnv } from '../../env';

/** Routes /api/memories : branchées par createApp(), implémentées par le propriétaire de la feature. */
export const memoriesRoutes = new Hono<AppEnv>();
