import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { TtlCache } from './cache';
import { pickBySeed, sha256, stableSeed } from './hash';
import { extractJson, repairInstruction, validateJson, withJsonInstructions } from './json';

describe('hash', () => {
  it('stableSeed est déterministe et discriminant', () => {
    expect(stableSeed('musée')).toBe(stableSeed('musée'));
    expect(stableSeed('musée')).not.toBe(stableSeed('musee'));
    expect(stableSeed('')).toBe(0x811c9dc5);
  });

  it('pickBySeed choisit toujours le même élément pour la même graine', () => {
    expect(pickBySeed(['a', 'b', 'c'], 4)).toBe('b');
    expect(() => pickBySeed([], 1)).toThrow(RangeError);
  });

  it('sha256 renvoie une empreinte hexadécimale', () => {
    expect(sha256('abc')).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe('TtlCache', () => {
  it('expire les entrées et évince la plus ancienne', () => {
    let now = 0;
    const cache = new TtlCache<number>({ maxEntries: 2, ttlMs: 100, now: () => now });
    cache.set('a', 1);
    cache.set('b', 2);
    expect(cache.get('a')).toBe(1);
    cache.set('c', 3);
    expect(cache.get('b')).toBeUndefined();
    expect(cache.get('a')).toBe(1);
    expect(cache.size).toBe(2);
    now = 500;
    expect(cache.get('c')).toBeUndefined();
    expect(cache.get('inconnue')).toBeUndefined();
  });

  it('garde au moins une entrée et utilise Date.now par défaut', () => {
    const cache = new TtlCache<string>({ maxEntries: 0, ttlMs: 60_000 });
    cache.set('x', 'un');
    cache.set('y', 'deux');
    expect(cache.size).toBe(1);
    expect(cache.get('y')).toBe('deux');
  });
});

describe('json', () => {
  const schema = z.object({ text: z.string() });

  it.each([
    ['{"text":"ok"}', { text: 'ok' }],
    ['```json\n{"text":"ok"}\n```', { text: 'ok' }],
    ['```\n{"text":"ok"}', { text: 'ok' }],
    ['Voici : {"text":"ok"} fin', { text: 'ok' }],
  ])('extractJson lit %j', (raw, expected) => {
    expect(extractJson(raw)).toEqual(expected);
  });

  it.each(['pas de json', '} à l’envers {'])('extractJson rejette %j', (raw) => {
    expect(() => extractJson(raw)).toThrow(SyntaxError);
  });

  it('validateJson signale les problèmes sans lever', () => {
    expect(validateJson('{"text":"ok"}', schema)).toEqual({ ok: true, data: { text: 'ok' } });
    expect(validateJson('rien', schema)).toMatchObject({ ok: false });
    const invalid = validateJson('{"text":3}', schema);
    expect(invalid.ok).toBe(false);
    expect(invalid.ok ? '' : invalid.problem).toContain('text');
    const root = validateJson('{"a":1}', z.string());
    expect(root.ok ? '' : root.problem).toContain('(racine)');
  });

  it('withJsonInstructions ajoute le schéma quand il est représentable', () => {
    expect(withJsonInstructions('Système', schema)).toContain('"text"');
    expect(withJsonInstructions('Système', z.date())).not.toContain('Schéma JSON');
    expect(repairInstruction('text manquant')).toContain('text manquant');
  });
});
