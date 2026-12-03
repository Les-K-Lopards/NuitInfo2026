import type { ZodType } from 'zod';
import type { AuditSink } from './audit';
import { pickBySeed, stableSeed } from './hash';
import {
  LlmError,
  type CompleteJsonOptions,
  type CompleteTextOptions,
  type LlmClient,
  type MockHandler,
  type MockRequest,
} from './types';

const handlers = new Map<string, MockHandler>();

/** Registers the deterministic mock answer of a feature (replaces any previous one). */
export function registerMock(feature: string, handler: MockHandler): void {
  handlers.set(feature, handler);
}

export function unregisterMock(feature: string): void {
  handlers.delete(feature);
}

export function hasMock(feature: string): boolean {
  return handlers.has(feature);
}

const GENERIC_TEXTS = [
  "Les archives de Mnémosyne sont en mode hors ligne : voici la version conservée par le musée. Chaque souvenir compte, et celui-ci mérite qu'on s'y arrête un instant.",
  'Mnémosyne répond depuis sa mémoire locale. Prenez le temps de regarder les cartels : ils racontent comment des femmes et des hommes ont changé le cours des choses.',
  "Mnémosyne consulte ses registres hors ligne. Ce souvenir fait partie de l'histoire que nous essayons de préserver avant qu'elle ne s'efface.",
] as const;

/** Last user message read as JSON and validated: lets a mock rebuild its answer from the facts it was given. */
export function readPayload<T>(request: MockRequest, schema: ZodType<T>): T | undefined {
  const content = request.messages.findLast((message) => message.role === 'user')?.content ?? '';
  try {
    const parsed = schema.safeParse(JSON.parse(content));
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

export function buildMockRequest(opts: CompleteTextOptions, kind: MockRequest['kind']): MockRequest {
  const seed = stableSeed(
    JSON.stringify([opts.feature, kind, opts.system, opts.messages.map((m) => [m.role, m.content])]),
  );
  return { feature: opts.feature, system: opts.system, messages: opts.messages, kind, seed };
}

/** Runs the registered mock of a text request; generic deterministic text without a handler. */
export function mockText(opts: CompleteTextOptions): string {
  const request = buildMockRequest(opts, 'text');
  const handler = handlers.get(opts.feature);
  if (!handler) {
    return pickBySeed(GENERIC_TEXTS, request.seed);
  }
  const answer = handler(request);
  return typeof answer === 'string' ? answer : JSON.stringify(answer);
}

/** Runs the registered mock of a JSON request and validates it against the schema. */
export function mockJson<T>(opts: CompleteJsonOptions<T>): T {
  const handler = handlers.get(opts.feature);
  if (!handler) {
    throw new LlmError('llm_no_mock', `Aucune réponse hors ligne pour « ${opts.feature} ».`);
  }
  const parsed = opts.schema.safeParse(handler(buildMockRequest(opts, 'json')));
  if (!parsed.success) {
    throw new LlmError('llm_invalid_output', `Réponse hors ligne invalide pour « ${opts.feature} ».`);
  }
  return parsed.data;
}

export function createMockLlm(audit: AuditSink = () => undefined): LlmClient {
  return {
    mode: 'mock',
    completeJson: <T>(opts: CompleteJsonOptions<T>) =>
      Promise.resolve().then(() => {
        audit(opts.feature, 'mock');
        return mockJson(opts);
      }),
    completeText: (opts: CompleteTextOptions) =>
      Promise.resolve().then(() => {
        audit(opts.feature, 'mock');
        return mockText(opts);
      }),
  };
}
