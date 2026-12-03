import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { AuditLog } from './audit';
import { createLlm } from './client';
import { createMockLlm } from './mock';
import { createOpenAiLlm } from './openai';
import { fakeFetch, noSleep } from './testing';

const base = { system: 's', messages: [{ role: 'user' as const, content: 'm' }] };

describe('AuditLog', () => {
  it('compte par fonctionnalité et issue, sans contenu, dans une fenêtre bornée', () => {
    const log = new AuditLog(2, () => 7);
    log.record('explain', 'live');
    log.record('explain', 'cache');
    log.record('bluff', 'mock');
    expect(log.recent()).toEqual([
      { at: 7, feature: 'explain', outcome: 'cache' },
      { at: 7, feature: 'bluff', outcome: 'mock' },
    ]);
    expect(log.summary()).toEqual({ explain: { cache: 1 }, bluff: { mock: 1 } });
    expect(new AuditLog(0).recent()).toEqual([]);
  });

  it('trace les appels du mock et du client live', async () => {
    const log = new AuditLog();
    await createMockLlm(log.record).completeText({ feature: 'f', ...base });
    const live = createOpenAiLlm(
      { baseUrl: 'https://llm.example.test', apiKey: ['cle', 'factice'].join('-'), model: 'm' },
      { fetch: fakeFetch({ content: 'ok' }, { status: 401 }), sleep: noSleep, audit: log.record },
    );
    await live.completeText({ feature: 'g', ...base });
    await live.completeText({ feature: 'g', ...base });
    await live.completeText({ feature: 'g', ...base, messages: [{ role: 'user', content: 'autre' }] });
    await expect(live.completeJson({ feature: 'sans-mock', ...base, schema: z.object({ x: z.string() }) })).rejects.toThrow();
    expect(log.summary()).toEqual({ f: { mock: 1 }, g: { live: 1, cache: 1, fallback: 1 }, 'sans-mock': { error: 1 } });
  });

  it('branche le journal global par défaut dans createLlm', async () => {
    const log = new AuditLog();
    await createLlm({}, { audit: log.record }).completeText({ feature: 'h', ...base });
    expect(log.summary()).toEqual({ h: { mock: 1 } });
    expect(createLlm({}).mode).toBe('mock');
  });
});
