import { exhibits, getExhibit } from '@mnemosyne/content';
import type { Exhibit } from '@mnemosyne/core/museum';
import { createRng } from '@mnemosyne/core/shared';
import { Hono, type Context } from 'hono';
import type { AppEnv } from '../../env';
import { auditLog, LlmError } from '../../llm';
import { apiError, limitBody, MAX_BODY_BYTES, parseJsonBody, rateLimit } from '../../security/http';
import { BLUFF_FEATURE, bluffInputSchema, generateBluff, pickInspirations, type Picker } from './bluff';
import { EXPLAIN_FEATURE, explainExhibit, explainInputSchema } from './explain';
import { resolveExhibits, type ExhibitLookup } from './facts';
import { NARRATE_FEATURE, narrateInputSchema, narrateTour } from './narrate';

export const AI_RATE_LIMIT = { limit: 20, windowMs: 60_000 };

export interface AiRoutesOptions {
  lookup?: ExhibitLookup;
  catalog?: () => readonly Exhibit[];
  picker?: () => Picker;
  rateLimit?: { limit: number; windowMs: number };
}

async function withLlm(c: Context<AppEnv>, run: () => Promise<Response>): Promise<Response> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof LlmError) {
      return apiError(c, 503, 'ia_indisponible', 'L’IA du musée est momentanément indisponible. Réessayez dans un instant.');
    }
    throw error;
  }
}

/** Routes `/api/ai/*`: status, tour narration, Fortuna's bluffs and exhibit explanations. */
export function createAiRoutes(options: AiRoutesOptions = {}): Hono<AppEnv> {
  const lookup = options.lookup ?? getExhibit;
  const catalog = options.catalog ?? (() => exhibits);
  const picker = options.picker ?? (() => createRng());
  const limits = options.rateLimit ?? AI_RATE_LIMIT;
  const routes = new Hono<AppEnv>();

  routes.get('/status', (c) =>
    c.json({
      llm: c.get('deps').llm.mode,
      features: [NARRATE_FEATURE, BLUFF_FEATURE, EXPLAIN_FEATURE],
      limits: { requestsPerMinute: Math.round((limits.limit * 60_000) / limits.windowMs), maxBodyBytes: MAX_BODY_BYTES },
      usage: auditLog.summary(),
    }),
  );

  routes.post('*', rateLimit(limits), limitBody());

  routes.post('/narrate-tour', async (c) => {
    const body = await parseJsonBody(c, narrateInputSchema);
    if (!body.ok) {
      return body.response;
    }
    const found = resolveExhibits(body.data.tour.exhibitIds, lookup);
    if (found.length === 0) {
      return apiError(c, 404, 'oeuvres_inconnues', 'Aucune œuvre de cette visite n’existe dans le musée.');
    }
    const { audience, needs } = body.data.profile;
    return withLlm(c, async () =>
      c.json({ text: await narrateTour(c.get('deps').llm, found, audience, needs?.easyRead ?? false) }),
    );
  });

  routes.post('/bluff', async (c) => {
    const body = await parseJsonBody(c, bluffInputSchema);
    if (!body.ok) {
      return body.response;
    }
    const inspirations = pickInspirations(catalog(), picker());
    if (inspirations.length === 0) {
      return apiError(c, 503, 'catalogue_vide', 'Le musée n’a encore aucune œuvre pour inspirer Fortuna.');
    }
    return withLlm(c, async () =>
      c.json({ card: await generateBluff(c.get('deps').llm, inspirations, body.data.difficulty) }),
    );
  });

  routes.post('/explain', async (c) => {
    const body = await parseJsonBody(c, explainInputSchema);
    if (!body.ok) {
      return body.response;
    }
    const exhibit = lookup(body.data.exhibitId);
    if (!exhibit) {
      return apiError(c, 404, 'oeuvre_inconnue', 'Cette œuvre n’existe pas dans le musée.');
    }
    return withLlm(c, async () =>
      c.json({ text: await explainExhibit(c.get('deps').llm, exhibit, body.data.level) }),
    );
  });

  return routes;
}

export const aiRoutes = createAiRoutes();
