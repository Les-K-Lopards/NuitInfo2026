# Architecture de Mnémosyne

Monorepo npm (workspaces), TypeScript strict, ESM.

| Paquet | Rôle |
|---|---|
| `apps/web` (`@mnemosyne/web`) | Front React 19 + Vite + React Router, CSS Modules et design tokens |
| `apps/api` (`@mnemosyne/api`) | Hono : `/api/*` et `/mcp`, une seule fabrique `createApp(deps)` |
| `packages/core` (`@mnemosyne/core/{shared,museum,casino,detective}`) | Logique métier pure, partagée par le web, l'API et le MCP |
| `packages/content` (`@mnemosyne/content`) | Données JSON + schémas zod + chargeur typé |
| `packages/litha-coffee-loader` (publié sur npm sous `litha-coffee-machine-loader` ; alias interne `@k-lopards/litha-coffee-loader`) | Loader « machine à café », zéro dépendance |
| `api/` | Adaptateur Vercel de `createApp()` |

Les paquets internes sont importés depuis leurs sources (`src/**/index.ts`), sans étape de build : des alias dans `tsconfig.base.json`, `vitest.config.ts` et `apps/web/vite.config.ts` les font pointer vers les sources du dépôt.

## Commandes

| Commande | Effet |
|---|---|
| `npm run dev` | API (`API_PORT`, 8787 par défaut) + web (`PORT`, 5173 par défaut, proxy `/api` et `/mcp` vers l'API) |
| `npm test` | Toute la suite Vitest (seul script `test` du dépôt, utilisé par l'usine Toyota) |
| `npm run test:ci` | Tests + couverture v8 avec seuils (lignes 85, branches 80, fonctions 80, instructions 85) |
| `npm run lint` / `typecheck` / `dup` / `audit` | ESLint (interdits du projet), `tsc`, jscpd ≤ 3 %, `npm audit` (prod, high) |
| `npm run verify` | Tout ce qui précède + build : c'est le job `verify` de `.github/workflows/ci.yml` |
| `npm run build:vercel` | Construit `.vercel/output` (Build Output API v3) |

## Déploiement (Vercel)

`vercel.json` lance `npm ci --ignore-scripts` puis `npm run build:vercel`, qui produit :

- `.vercel/output/static` : le front buildé (`apps/web/dist`) ;
- `.vercel/output/functions/server.func` : une fonction Node 22, `api/vercel.ts` empaqueté par esbuild avec toutes ses dépendances ;
- `.vercel/output/config.json` (copié de `deploy/vercel/config.json`) : `/api/*` et `/mcp` vont à la fonction, les fichiers statiques sont servis tels quels, toute autre route renvoie `index.html` (routage côté client).

`deploy/vercel/config.json` pose aussi les en-têtes de sécurité sur toutes les réponses : CSP stricte (`script-src 'self' 'wasm-unsafe-eval'` pour le décodeur WebAssembly de la 3D, aucune ressource externe, `frame-ancestors 'none'`), `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, et un cache immuable sur `/assets/*` (fichiers nommés par empreinte). HSTS est fourni par Vercel.

Déploiement continu : le projet Vercel est relié au dépôt GitHub, branche de production `main`.

**En ligne : <https://mnemosyne-klopards.vercel.app>** (alias de production, égal à `PUBLIC_SITE_URL`). Points d'entrée : `/api/health` (santé, fournisseur LLM actif) et `/mcp` (serveur MCP, HTTP streamable). Vérifié le 4/12 à 03:00 : toutes les routes du front en accès direct (200), `/mcp` `initialize` OK, origine non autorisée → 403, audit axe WCAG 2.2 AA sans violation sur 10 pages, aucune erreur JavaScript.

## Variables d'environnement

À définir dans l'hébergeur (et dans `.env` en local), **jamais dans le dépôt**. `.env.example` liste les noms sans valeur. Toutes sont validées par zod au démarrage (`apps/api/src/env.ts`) ; une variable vide vaut « absente ».

| Variable | Rôle | Défaut |
|---|---|---|
| `LLM_PROVIDER` | `openai` (API compatible OpenAI) ou `mock` | `mock` ; mock forcé sans clé |
| `LLM_BASE_URL` | URL https de l'API compatible OpenAI | — |
| `LLM_API_KEY` | Clé du fournisseur LLM (secret) | — |
| `LLM_MODEL` | Modèle utilisé | — |
| `MCP_WRITE_TOKENS` | Jetons Bearer des outils MCP en écriture, séparés par des virgules, au format `nom=jeton` (16 caractères au moins ; seul leur condensé SHA-256 est gardé en mémoire) | aucun : écriture refusée |
| `PUBLIC_SITE_URL` | URL https publique du site (liens profonds du MCP) | sur Vercel, `https://` + `VERCEL_PROJECT_PRODUCTION_URL` ; sinon `https://mnemosyne-klopards.vercel.app` |
| `ALLOWED_HOSTS` | Hôtes supplémentaires acceptés par le serveur MCP (protection DNS rebinding), séparés par des virgules | hôte de `PUBLIC_SITE_URL` et hôtes du déploiement Vercel |
| `ALLOWED_ORIGINS` | Origines supplémentaires acceptées par le serveur MCP (en-tête `Origin`), séparées par des virgules | mêmes valeurs que les hôtes |
| `VERCEL_URL` / `VERCEL_BRANCH_URL` / `VERCEL_PROJECT_PRODUCTION_URL` | Variables système fournies par Vercel, jamais à définir : leurs hôtes sont acceptés automatiquement par le MCP | — |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Persistance du livre d'or (optionnelle) | stockage en mémoire |
| `API_PORT` | Port de l'API en développement local | 8787 |
