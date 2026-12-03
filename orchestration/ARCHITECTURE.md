# Architecture (figée)

### 3.1 Stack
- **Node ≥ 20**, **npm workspaces** (pas de pnpm ni yarn), TypeScript `strict` partout, ESM.
- **`apps/web`** : React 19 + Vite + React Router + **CSS Modules** et design tokens en **CSS custom properties** (pas de Tailwind : ses at-rules déclenchent des règles Sonar CSS). État : zustand avec persistance localStorage. Polices **auto-hébergées** via `@fontsource/*` (ex. Atkinson Hyperlegible pour le texte). **Aucune ressource chargée depuis un CDN.**
- **3D** : **three.js « vanilla »** (impératif) encapsulé dans un composant React (pas de react-three-fiber : ses props JSX non-DOM risquent de lever la règle Sonar S6747, et le code impératif se teste plus facilement). Compression **meshopt** (le décodeur est importé depuis `three/examples/jsm`, donc bundlé), **pas de Draco ni de KTX2** (il faudrait commiter des décodeurs vendor). Route chargée à la demande.
- **`apps/api`** : **Hono** (TS) exposant `/api/*` et `/mcp` ; une seule fabrique `createApp()` avec deux adaptateurs : Node (`@hono/node-server`, qui sert aussi le front buildé) et serverless (Vercel) si c'est la cible retenue.
- **`packages/core`** : logique métier **pure** (pas de DOM, pas de réseau) partagée par le web, l'API **et le MCP** (c'est ce qui rend l'intégration réelle) : musée (recherche, frise, visites), casino (rng, jetons, roue, recommandeur, bluff, Elo), détective (features, scoring bayésien, machine à états).
- **`packages/content`** : données en **JSON** (salles, œuvres, visites, expositions, bluffs, textes) + schémas **zod** + chargeur typé. JSON plutôt que TS : de gros littéraux TS répétitifs gonfleraient la duplication mesurée par Sonar.
- **`packages/litha-coffee-loader`** : TS vanilla, **zéro dépendance**, Web Component + API impérative, build ESM + UMD + `.d.ts`.
- **MCP** : SDK TypeScript **v2** : `@modelcontextprotocol/server` + `@modelcontextprotocol/hono` (`createMcpHandler(factory)`, `createMcpHonoApp({ host, allowedHosts })`), révision **2026-07-28** compatible avec les clients 2025, transport **Streamable HTTP sans état** (fabrique par requête) + `serveStdio` en local. Sources : `modelcontextprotocol.io/docs/2026-07-28` et `github.com/modelcontextprotocol/typescript-sdk` (`docs/serving/hono.md`, `docs/serving/http.md`).
- **Validation** : zod (v4) à **toutes** les frontières (API, MCP, contenu, sorties LLM).
- **LLM** : passerelle maison **agnostique** (API compatible OpenAI : `LLM_BASE_URL` + `LLM_API_KEY` + `LLM_MODEL`) + fournisseur **`mock` déterministe** (tests, dev, hors ligne). **Aucun appel réseau dans les tests.**
- **Tests** : Vitest, **une seule config racine** avec `projects` (web en jsdom/happy-dom, le reste en node/happy-dom), Testing Library, `vitest-axe`, couverture v8 → LCOV.
- **Qualité** : ESLint flat config (typescript-eslint, **eslint-plugin-sonarjs**, jsx-a11y, react-hooks), Prettier, **jscpd** (seuil 3 %, tests compris), `npm audit`.

### 3.2 Arborescence cible (pré-câblée par claude-1 dès le scaffold)
```
/
├─ AGENTS.md  CLAUDE.md  GEMINI.md  README.md  LICENSE (MIT)  .env.example  .gitignore  .nvmrc
├─ package.json            ← workspaces + LE SEUL script "test" du dépôt (= vitest run)
├─ package-lock.json       ← seul lockfile, à la racine
├─ vitest.config.ts  eslint.config.js  tsconfig.base.json  .jscpd.json
├─ .github/workflows/
│   ├─ appeler-tps-challenge.yml   ← fichier Toyota : JAMAIS modifié
│   └─ ci.yml                      ← notre CI (PR + push develop)
├─ apps/web/
│   ├─ index.html  vite.config.ts  public/museum/*.glb
│   └─ src/{main.tsx, app/, design/, lib/, features/{museum,a11y,casino,detective,museum3d,cafe,memories,jury}/}
├─ apps/api/src/{app.ts, node.ts, env.ts, security/, llm/, routes/{ai,detective,memories}/, store/, mcp/}
├─ api/                    ← adaptateur Vercel, seulement si cette cible est retenue
├─ packages/core/src/{shared,museum,casino,detective}/
├─ packages/content/{data/*.json, data/copy/*.json, src/}
├─ packages/litha-coffee-loader/{src/, demo/, README.md, package.json}
├─ docs/{jury/, mcp/, detective/, videos/, architecture.md, accessibilite.md, ia.md, 3d.md, kaizen.md}
└─ orchestration/{PLAN,BOARD,OWNERSHIP,CONTRACTS,JOURNAL,HUMANS,HANDOVER}.md, status/, briefs/
```
Interdits de nommage : aucun dossier `model/`, `dto/`, `entity/` ou `vendor/`, et aucun fichier `*.min.js` (l'usine Toyota les exclut automatiquement du scan ; on veut un scan intégral et irréprochable). **Aucun `sonar-project.properties`.**

### 3.5 Déploiement et environnement
- **Cible par défaut : Vercel** (front statique + Hono en fonctions ; `/mcp` réécrit vers la fonction ; pas de mise en veille). **Repli : Render** (un seul service Node qui sert front + `/api` + `/mcp`). claude-1 tranche en 10 minutes selon les comptes disponibles.
- **Premier déploiement public ≤ 23:30**, puis déploiement continu depuis `main`.
- Variables (dans l'hébergeur et l'env Murmell, **jamais dans le dépôt**) : `LLM_PROVIDER` (`openai`|`mock`), `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`, `MCP_WRITE_TOKENS` (liste), `PUBLIC_SITE_URL`, `ALLOWED_HOSTS`, `ALLOWED_ORIGINS`, optionnel `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN` (persistance du livre d'or). `.env.example` commité **sans valeurs**.
- Ports en dev (lancés une seule fois, par claude-1) : web 5173 (proxy Vite vers `/api` et `/mcp`), API 8787. L'aperçu (preview) Murmell sert aux humains pour tester.
