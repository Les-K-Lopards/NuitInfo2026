import { describe, expect, it } from 'vitest';
import { parseEnv, platformHosts, publicSiteUrl } from './env';

describe('parseEnv', () => {
  it('applique les valeurs par défaut', () => {
    const env = parseEnv({});
    expect(env.LLM_PROVIDER).toBe('mock');
    expect(env.MCP_WRITE_TOKENS).toEqual([]);
    expect(env.LLM_API_KEY).toBeUndefined();
  });

  it('découpe les listes et ignore les valeurs vides', () => {
    const env = parseEnv({
      LLM_PROVIDER: 'openai',
      LLM_API_KEY: '  ',
      MCP_WRITE_TOKENS: 'test-token, autre-jeton ,,',
      ALLOWED_ORIGINS: 'https://example.org',
      IGNORED: 'x',
    });
    expect(env.LLM_PROVIDER).toBe('openai');
    expect(env.LLM_API_KEY).toBeUndefined();
    expect(env.MCP_WRITE_TOKENS).toEqual(['test-token', 'autre-jeton']);
    expect(env.ALLOWED_ORIGINS).toEqual(['https://example.org']);
  });

  it.each([
    ['fournisseur inconnu', { LLM_PROVIDER: 'autre' }],
    ['URL non https', { PUBLIC_SITE_URL: 'ftp://example.org' }],
  ])('refuse : %s', (_label, source) => {
    expect(() => parseEnv(source)).toThrow();
  });
});

describe('variables système de Vercel', () => {
  it('liste les hôtes du déploiement et déduit l’URL publique de la production', () => {
    const env = parseEnv({
      VERCEL_URL: 'musee-abc.vercel.app',
      VERCEL_PROJECT_PRODUCTION_URL: 'musee.vercel.app',
    });
    expect(platformHosts(env)).toEqual(['musee.vercel.app', 'musee-abc.vercel.app']);
    expect(publicSiteUrl(env)).toBe('https://musee.vercel.app');
  });

  it('préfère PUBLIC_SITE_URL et reste vide hors de Vercel', () => {
    expect(
      publicSiteUrl(
        parseEnv({
          PUBLIC_SITE_URL: 'https://musee.example',
          VERCEL_PROJECT_PRODUCTION_URL: 'x.vercel.app',
        }),
      ),
    ).toBe('https://musee.example');
    expect(publicSiteUrl(parseEnv({}))).toBeUndefined();
    expect(platformHosts(parseEnv({}))).toEqual([]);
  });
});
