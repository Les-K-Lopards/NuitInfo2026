# Brief — claude-1 (Halil Bronja, Opus 5.5, high) — Plateforme et DevOps (chemin critique, suppléant du chef)

**Contexte** : Mnémosyne, le Musée des souvenirs du futur (2006→2046), Nuit de l'Info 2026, équipe Les K-Lopards. Fin vendredi 4/12 à 08:01, heure de Paris (toutes les heures ci-dessous). Chef d'orchestre : claude-3 (Aymeric).

**À lire d'abord** : `orchestration/REGLES.md` (règles communes, git, interdits Sonar), `orchestration/DEFIS.md` (défis et produit), `orchestration/CONTRACTS.md`, `orchestration/OWNERSHIP.md`, `orchestration/ARCHITECTURE.md`.

**Ta mission** : Monter en 30 minutes un monorepo vert qui pré-câble toutes les features, puis la CI et le déploiement. Tout le monde attend ton scaffold : livre-le vite, en 2 ou 3 commits, puis enrichis.

**Défi(s) servi(s)** : Toyota (B) avant tout ; sert tous les autres. Critères officiels : `orchestration/DEFIS.md` §1.3 ; livrables : §9.

**Tes chemins (réserve-les avec `board_claim`)** : fichiers racine et dépendances, configs, `.github/workflows/ci.yml`, `apps/web/{index.html,vite.config.ts,src/main.tsx}`, `apps/api/src/{app.ts,node.ts,env.ts}`, `api/`, config de déploiement, `docs/architecture.md`

**Tu consommes** : `orchestration/CONTRACTS.md` (tous), `orchestration/TOYOTA.md` (lis-le en entier : c'est ce qui note le dépôt)
**Tu exposes** : le scaffold : workspaces `@mnemosyne/*`, types des contrats, stubs et registres de `CONTRACTS.md` §5, `rng.ts` testé

## Tâches (P0 d'abord ; P2 seulement si tout est vert)
**Possède** : fichiers racine, dépendances, configs, `ci.yml`, `apps/web/{index.html,vite.config.ts,src/main.tsx}`, `apps/api/src/{app.ts,node.ts,env.ts}`, `api/`, configuration de déploiement.
- **PLAT-1 (P0, ≤ 22:20 — scaffold v1, viser un push en 30 min)** : npm workspaces (`apps/web`, `apps/api`, `packages/core`, `packages/content`, `packages/litha-coffee-loader`) ; `tsconfig.base.json` strict ; ESLint flat (typescript-eslint, sonarjs, jsx-a11y, react-hooks + interdits de `orchestration/REGLES.md` §3) ; Prettier ; `.gitignore` (`node_modules`, `dist`, `coverage`, `.env*` sauf `.env.example`, `.vercel`, `.scannerwork`, `*.blend*`) ; `.nvmrc` ; `.env.example` ; LICENSE MIT.
  - `vitest.config.ts` racine avec `projects` ; couverture v8 dont `include` = **toutes** les sources `apps/*/src/**` et `packages/*/src/**` (pour refléter Sonar ; n'exclure que ce que Sonar exclut) ; **aucun seuil dans la config**.
  - Scripts racine : `test` (= `vitest run`, le seul script `test` du dépôt), `test:ci` (couverture + seuils lignes 85 / branches 80 / fonctions 80 / instructions 85), `lint`, `typecheck`, `dup` (jscpd ≤ 3 %, tests compris), `audit` (`npm audit --omit=dev --audit-level=high`), `build`, `verify` (tout), `dev` (web + api via concurrently).
  - **Squelette pré-câblé** : chaque dossier de feature reçoit un module stub + un test qui passe, et il est **déjà enregistré** dans le registre des routes web (imports lazy) et dans `createApp()` (toutes les routes API + `/mcp`). Les propriétaires ne touchent jamais aux registres partagés. Types des contrats (`orchestration/CONTRACTS.md`) matérialisés ; `rng.ts` livré avec ses tests.
  - Dépendances installées d'emblée (dernières versions stables, compatibilité vérifiée ; **`vitest` et `@vitest/coverage-v8` à la même version**) : react, react-dom, react-router, zustand, three, hono, @hono/node-server, zod, @modelcontextprotocol/server, @modelcontextprotocol/hono, @fontsource/atkinson-hyperlegible(-next) ; dev : typescript, vite, @vitejs/plugin-react, vitest, @vitest/coverage-v8, happy-dom ou jsdom, @testing-library/react, @testing-library/user-event, @testing-library/jest-dom, vitest-axe, eslint et plugins, prettier, jscpd, tsx, concurrently, tsup. Les outils ponctuels (gltf-transform, Playwright pour les captures vidéo) s'utilisent via `npx` **sans entrer dans le lockfile** : `npm ci` doit rester rapide (limite de 300 s chez Toyota).
  - Serveur de dev lancé dans ton worktree sur `$PORT` (web, proxy `/api` et `/mcp` vers l'API sur un port de `$MURMELL_PORT_BASE`…), ports lus dans l'environnement (rien en dur) ; ouvre l'aperçu Murmell pour les humains.
- **PLAT-2 (P0, ≤ 22:40)** : `ci.yml` sur `pull_request` et push `develop` : `npm ci` → `npm run verify` ; job nommé **`verify`** ; permissions en lecture ; actions épinglées par SHA.
- **PLAT-3 (P0, ≤ 23:30)** : déploiement en ligne (site + `/api/health` + `/mcp`) avec les comptes des humains, variables documentées dans `docs/architecture.md`, déploiement automatique depuis `main`.
- **PLAT-4 (P1)** : analyse SonarCloud des PR dans `ci.yml` (arguments en ligne de commande uniquement, mêmes exclusions que Toyota, **pas de `sonar-project.properties`**) → check requis ; budget de taille du loader ; smoke test Playwright + axe sur le déploiement (hors `npm test`).
- **Ensuite** : « réparateur Sonar » en binôme avec claude-3, et suppléant du chef.
- Sous-agents : `tooling`, `ci-deploy`, `api-skeleton`, `reviewer`.

## Points propres à ton rôle
- Workspaces en globs (`apps/*`, `packages/*`). **Ne crée rien dans `packages/litha-coffee-loader/`** (claude-11 le crée ; tu ajoutes seulement ses devDependencies à la racine et tu régénères le lockfile après son intégration) **ni dans `packages/content/data/copy/`** (antigravity-2). Crée en revanche des JSON minimaux valides dans `packages/content/data/` (6 salles, 2 œuvres, 1 visite, 1 exposition, 2 bluffs) : antigravity-1 les complétera après ton scaffold.
- **Dès que le scaffold v1 est commité sur `agent/claude-1`** : `board_message` à claude-3 avec le hash, il l'intègre et le pousse tout de suite (premier push sur `main`).
- Stubs : chaque point de branchement de `CONTRACTS.md` §5 existe avec un test qui passe (`features/<f>/routes.tsx`, `apps/api/src/routes/<x>/index.ts`, `apps/api/src/mcp/index.ts`, `apps/api/src/llm/index.ts` (mock minimal), `apps/api/src/store/index.ts`, `features/casino/store.ts`, `features/a11y/store.ts`, `packages/content/src/index.ts`, `packages/core/src/<domaine>/{index,types}.ts`).
- `vitest.config.ts` : couverture v8, `include` = `apps/*/src/**` et `packages/*/src/**`, **aucun seuil** ; LCOV à la racine.
- Demandes `DEPS:` des autres : installe-les par lots toutes les 15 min environ et commite `package.json` + lockfile ensemble.
- `gh` est déjà authentifié (compte admin de Diya). Le fichier Toyota `.github/workflows/appeler-tps-challenge.yml` est créé par claude-3 seul : ne le crée pas, ne le modifie jamais.
- Tu es **suppléant du chef** : si claude-3 ne répond plus pendant 15 min, reprends via `orchestration/HANDOVER.md`.

**Points de contrôle** : 23:00, 00:30, 01:30 (point P0 : chaque pilier démontrable), 03:00, 04:30, 06:00 (gel des fonctionnalités). Statut à jour à chaque point.

**Fini** : `orchestration/REGLES.md` §7, plus les critères de tes tâches.

**Ne fais pas** : écrire hors de tes chemins ; toucher à `main`, `develop`, `AGENTS.md` ou au fichier Toyota ; `git push` ; ajouter une dépendance toi-même ; `Math.random()` ; attendre une validation pour avancer.

**Premier geste** :
1. `git switch -c agent/claude-1 develop` dans ton worktree (une seule fois).
2. Écris ton plan en 5 lignes dans `orchestration/status/claude-1.md`.
3. Démarre immédiatement. Unité prête = commit sur `agent/claude-1` + ligne « PRÊT À INTÉGRER » (fichiers, message, test) dans ton statut + `board_message` à claude-3, qui l'intègre dans `develop`.
