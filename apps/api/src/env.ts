import { z } from 'zod';
import type { LlmClient } from './llm';
import type { MemoryStore } from './store';

export const API_VERSION = '0.1.0';

const optionalText = z.string().min(1).optional();
const optionalUrl = z.url({ protocol: /^https$/ }).optional();
const csvList = z
  .string()
  .optional()
  .transform((value) =>
    (value ?? '')
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item.length > 0),
  );

/** Variables d'environnement (orchestration/CONTRACTS.md §8), validées au démarrage. */
export const envSchema = z.object({
  LLM_PROVIDER: z.enum(['openai', 'mock']).default('mock'),
  LLM_BASE_URL: optionalUrl,
  LLM_API_KEY: optionalText,
  LLM_MODEL: optionalText,
  MCP_WRITE_TOKENS: csvList,
  PUBLIC_SITE_URL: optionalUrl,
  ALLOWED_HOSTS: csvList,
  ALLOWED_ORIGINS: csvList,
  UPSTASH_REDIS_REST_URL: optionalUrl,
  UPSTASH_REDIS_REST_TOKEN: optionalText,
  /** Variables système de Vercel (noms d’hôte sans protocole), injectées à l’exécution. */
  VERCEL_URL: optionalText,
  VERCEL_BRANCH_URL: optionalText,
  VERCEL_PROJECT_PRODUCTION_URL: optionalText,
});

export type Env = z.infer<typeof envSchema>;

/** Une variable vide est traitée comme absente. */
export function parseEnv(source: Readonly<Record<string, string | undefined>>): Env {
  const known = Object.keys(envSchema.shape);
  const filled = Object.fromEntries(
    known.filter((key) => source[key]?.trim()).map((key) => [key, source[key]?.trim()]),
  );
  return envSchema.parse(filled);
}

/** Noms d’hôte du déploiement Vercel courant (production, branche, URL unique). */
export function platformHosts(env: Env): string[] {
  return [env.VERCEL_PROJECT_PRODUCTION_URL, env.VERCEL_BRANCH_URL, env.VERCEL_URL].filter(
    (host): host is string => host !== undefined,
  );
}

/** URL publique du site : PUBLIC_SITE_URL, sinon le domaine de production Vercel. */
export function publicSiteUrl(env: Env): string | undefined {
  if (env.PUBLIC_SITE_URL) return env.PUBLIC_SITE_URL;
  return env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`
    : undefined;
}

/** Dépendances injectées dans toutes les routes (c.get('deps')). */
export interface AppDeps {
  env: Env;
  llm: LlmClient;
  store: MemoryStore;
}

export interface AppEnv {
  Variables: { deps: AppDeps };
}
