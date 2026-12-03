# Propriété des fichiers — un fichier = un propriétaire

Mise à jour par claude-3 seulement. Le scaffold de claude-1 crée les fichiers initiaux (stubs, registres, types) ; ensuite chaque fichier appartient au propriétaire de son chemin.

| Chemins | Propriétaire |
|---|---|
| Fichiers racine (`package.json`, `package-lock.json` et **toutes les dépendances**, `tsconfig*.json`, `vitest.config.ts`, `eslint.config.js`, `.prettierrc`, `.jscpd.json`, `.gitignore`, `.nvmrc`, `.env.example`, `LICENSE`), `.github/workflows/ci.yml`, `apps/web/{index.html,vite.config.ts,src/main.tsx}`, `apps/api/src/{app.ts,node.ts,env.ts}`, `api/`, config de déploiement, `docs/architecture.md` | claude-1 (Halil) |
| `apps/web/src/app/**` (shell, layout, **registre des routes** après le scaffold), `apps/web/src/design/**`, `apps/web/src/lib/**`, `apps/web/src/features/{museum,a11y,jury}/**`, `packages/content/src/**` (schémas et chargeur), `packages/core/src/museum/{search,timeline}.ts` | claude-2 (Nathan) |
| `apps/web/src/features/museum3d/**`, `apps/web/public/museum/**`, `docs/3d.md` | codex-1 (Halil) |
| `packages/core/src/shared/rng.ts`, `packages/core/src/casino/**`, `packages/core/src/museum/planner.ts`, `apps/web/src/features/casino/**` (dont la 404 et les easter eggs) | claude-4 (Ferencz) |
| `apps/api/src/{llm,security,store}/**`, `apps/api/src/routes/{ai,memories}/**`, `apps/web/src/features/memories/**`, `docs/ia.md` | claude-10 (Muhammed) |
| `packages/core/src/detective/**`, `apps/api/src/routes/detective/**`, `apps/web/src/features/detective/**`, `docs/detective/**` | claude-12 (Sacha) |
| `apps/api/src/mcp/**`, `docs/mcp/**` | claude-9 (Raphaël) |
| `packages/litha-coffee-loader/**`, `apps/web/src/features/cafe/**` | claude-11 (Emre) |
| `packages/content/data/*.json` (hors `copy/`) | antigravity-1 (Diya) |
| `README.md`, `docs/jury/**`, `docs/videos/**`, `docs/accessibilite.md`, `docs/kaizen.md`, `packages/content/data/copy/*.json` | antigravity-2 (Yanis) |
| `CLAUDE.md`, `GEMINI.md`, `orchestration/**` (sauf `orchestration/status/<agent>.md`, écrit par chaque agent) | claude-3 (Aymeric) |
| `.github/workflows/appeler-tps-challenge.yml` | **personne** : généré une fois par claude-3, jamais modifié |
| `AGENTS.md` | Murmell (ignoré par git, ne pas commiter) |

## Règles
- `packages/core/src/museum/types.ts` et les autres `types.ts` de `packages/core` : créés par claude-1, modifiés seulement avec l'accord de claude-3.
- `packages/core/src/museum/index.ts` : claude-2 (il réexporte aussi `planner.ts` de claude-4).
- Pour un fichier d'un autre propriétaire : `board_message` à son propriétaire, ou à claude-3 qui arbitre et met ce tableau à jour.
- **Avant le merge du scaffold**, ne crée pas les fichiers que le scaffold va créer (`index.ts`, `routes.tsx`, `types.ts`, `store.ts` des points de branchement de `CONTRACTS.md` §5) : écris le reste de ton module, tu les reprendras après `git merge develop`.

## Worktrees (pour lire les statuts sur le disque)
Racine commune : `/data/murmell-canvas-c_69c03737ae2d4172a9980265352acbd1--w-<session>`

| Agent | Session |
|---|---|
| claude-1 | `n-mx7yz258-yzwfa` |
| codex-1 | `n-mx7yz8dq-78wyk` |
| claude-2 | `n-mx7z00oz-z9mu2` |
| claude-3 | `n-mx7z1oby-z8o1j` |
| antigravity-2 | `n-mx7z4dp4-yhvdo` |
| claude-4 | `n-mx7zf6bh-0d6o6` |
| claude-9 | `n-mx80zdii-479ep` |
| claude-10 | `n-mx810dou-rw6eo` |
| claude-11 | `n-mx8115hd-d9o0p` |
| claude-12 | `n-mx814aax-hvi58` |
| antigravity-1 | `n-mx7yyzt3-egatd` (à confirmer) |
