import { exhibits, getExhibit } from '@mnemosyne/content';
import type { Exhibit } from '@mnemosyne/core/museum';
import { createRng } from '@mnemosyne/core/shared';
import { Hono, type Context } from 'hono';
import { streamSSE } from 'hono/streaming';
import type { AppEnv } from '../../env';
import { auditLog, describeLlmConfig, LlmError, probeLlm } from '../../llm';
import { apiError, limitBody, MAX_BODY_BYTES, parseJsonBody, rateLimit } from '../../security/http';
import { BLUFF_FEATURE, bluffInputSchema, generateBluff, pickInspirations, type Picker } from './bluff';
import { EXPLAIN_FEATURE, explainExhibit, explainInputSchema } from './explain';
import { resolveExhibits, type ExhibitLookup } from './facts';
import type { Audience } from '../../llm/prompts/narrate';
import { NARRATE_FEATURE, narrateInputSchema, narrateTour, narrateTourStream } from './narrate';

export const PROBE_RATE_LIMIT = { limit: 3, windowMs: 10 * 60_000 };
export const AI_RATE_LIMIT = { limit: 20, windowMs: 60_000 };
const STREAM_ERROR = 'La narration s’est interrompue. Réessayez dans un instant.';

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
      config: describeLlmConfig(c.get('deps').env),
      features: [NARRATE_FEATURE, BLUFF_FEATURE, EXPLAIN_FEATURE],
      limits: { requestsPerMinute: Math.round((limits.limit * 60_000) / limits.windowMs), maxBodyBytes: MAX_BODY_BYTES },
      usage: auditLog.summary(),
    }),
  );

  routes.post('*', rateLimit(limits), limitBody());
  routes.post('/probe', rateLimit(PROBE_RATE_LIMIT), async (c) => c.json(await probeLlm(c.get('deps').llm)));

  /** Validated narration request, or the error response to send. */
  async function narrationOf(c: Context<AppEnv>): Promise<Response | { found: Exhibit[]; audience: Audience; easyRead: boolean }> {
    const body = await parseJsonBody(c, narrateInputSchema);
    if (!body.ok) {
      return body.response;
    }
    const found = resolveExhibits(body.data.tour.exhibitIds, lookup);
    if (found.length === 0) {
      return apiError(c, 404, 'oeuvres_inconnues', 'Aucune œuvre de cette visite n’existe dans le musée.');
    }
    return { found, audience: body.data.profile.audience, easyRead: body.data.profile.needs?.easyRead ?? false };
  }

  routes.post('/narrate-tour', async (c) => {
    const narration = await narrationOf(c);
    if (narration instanceof Response) {
      return narration;
    }
    const { found, audience, easyRead } = narration;
    return withLlm(c, async () => c.json({ text: await narrateTour(c.get('deps').llm, found, audience, easyRead) }));
  });

  routes.post('/narrate-tour/stream', async (c) => {
    const narration = await narrationOf(c);
    if (narration instanceof Response) {
      return narration;
    }
    const { found, audience, easyRead } = narration;
    return streamSSE(c, async (stream) => {
      try {
        for await (const text of narrateTourStream(c.get('deps').llm, found, audience, easyRead)) {
          await stream.writeSSE({ event: 'chunk', data: JSON.stringify({ text }) });
        }
        await stream.writeSSE({ event: 'done', data: '{}' });
      } catch {
        await stream.writeSSE({ event: 'error', data: JSON.stringify({ message: STREAM_ERROR }) });
      }
    });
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
