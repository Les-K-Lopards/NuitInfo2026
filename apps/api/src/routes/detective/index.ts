import { turnRequestSchema } from '@mnemosyne/core/detective';
import { Hono } from 'hono';
import type { AppEnv } from '../../env';
import { limitBody, parseJsonBody, rateLimit } from '../../security/http';
import { runTurn } from './turn';

/** 8 réponses de 2 000 caractères, leurs questions et des signaux, avec de la marge pour l'UTF-8. */
export const DETECTIVE_MAX_BODY_BYTES = 64 * 1024;

/** Routes /api/detective : un interrogatoire sans état, rejoué en entier à chaque tour. */
export const detectiveRoutes = new Hono<AppEnv>();

detectiveRoutes.use('/turn', limitBody(DETECTIVE_MAX_BODY_BYTES), rateLimit({ limit: 30, windowMs: 60_000 }));

detectiveRoutes.post('/turn', async (c) => {
  const parsed = await parseJsonBody(c, turnRequestSchema);
  if (!parsed.ok) return parsed.response;
  return c.json(await runTurn(parsed.data, c.get('deps').llm));
});
