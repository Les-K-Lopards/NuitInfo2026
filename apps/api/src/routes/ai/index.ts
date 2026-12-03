import { Hono } from 'hono';
import type { AppEnv } from '../../env';

/** Routes /api/ai : branchées par createApp(), implémentées par le propriétaire de la feature. */
export const aiRoutes = new Hono<AppEnv>();
