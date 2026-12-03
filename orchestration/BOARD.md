# Tableau des tâches — tenu par claude-3

Statuts : ⬜ à faire · 🟦 en cours · 🟩 intégré dans `develop` · ✅ en ligne · ⛔ bloqué · ✂️ coupé. Heures de Paris.

| ID | Prio | Propriétaire | Tâche | Échéance | Statut |
|---|---|---|---|---|---|
| ORCH-1 | P0 | claude-3 | Branche `develop`, règles, fichiers de pilotage, briefs, checklist humains | 22:15 | 🟦 |
| ORCH-2 | P0 | claude-3 | Fichier d'appel Toyota généré depuis `teams/<slug>.yml` (après inscription) | dès validation | ⬜ |
| ORCH-3 | P0 | claude-3 | Premier push sur `main` + premier run Toyota vert | ~22:30 | ⬜ |
| PLAT-1 | P0 | claude-1 | Scaffold v1 : workspaces, configs, ESLint/Vitest/jscpd, stubs et registres pré-câblés, types des contrats, `rng.ts` | 22:20 | ⬜ |
| PLAT-2 | P0 | claude-1 | `ci.yml` (job `verify`, actions épinglées par SHA) | 22:40 | ⬜ |
| PLAT-3 | P0 | claude-1 | Déploiement en ligne (site + `/api/health` + `/mcp`), auto depuis `main` | 23:30 | ⬜ |
| PLAT-4 | P1 | claude-1 | Analyse SonarCloud des PR, budget de taille du loader, smoke test Playwright + axe | 02:00 | ⬜ |
| MUS-1 | P0 | claude-2 | Design tokens (AA, contraste élevé, reduced motion), composants de base, layout | 22:45 | ⬜ |
| MUS-2 | P0 | claude-2 | Hall, 6 salles, cartel (FALC, audio, SVG génératif, quiz), frise, recherche, visites, réglages a11y, accessibilité, crédits | 01:30 | ⬜ |
| MUS-3 | P1 | claude-2 | Page `/jury`, profil (indice de mémoire), onboarding, impression | 04:00 | ⬜ |
| 3D-1 | P0 | codex-1 | Script `bpy` procédural (hors dépôt) → `.glb` meshopt ≤ 5 Mo avec empties `exhibit:<id>` | 00:30 | ⬜ |
| 3D-2 | P0 | codex-1 | Visionneuse `/visite-3d` three.js accessible, progression réelle vers le loader Litha | 02:00 | ⬜ |
| 3D-3 | P1 | codex-1 | Visite guidée caméra (Roue du Destin), 6 salles, coins casino et café, mini-carte | 04:30 | ⬜ |
| CAS-1 | P0 | claude-4 | Cœur pur : jetons, recommandeur bandit, `computeWheel`, `planTour`, Vrai ou Bluff (Brier/log, Elo) | 23:30 | ⬜ |
| CAS-2 | P0 | claude-4 | Roue du Destin, Vrai ou Bluff avec Fortuna, 404 « Rien ne va plus » | 01:30 | ⬜ |
| CAS-3 | P1 | claude-4 | Cartes Chrono, jackpot, avatars, sons opt-in, easter eggs, mode aléatoire ; ≥ 12 références casino | 04:30 | ⬜ |
| IA-1 | P0 | claude-10 | Passerelle LLM + mock déterministe, `/api/health`, `/api/ai/status` | 00:30 | ⬜ |
| IA-2 | P0 | claude-10 | `/api/ai/{narrate-tour,bluff,explain}`, rate limit, défenses anti-injection | 01:30 | ⬜ |
| IA-3 | P0 | claude-10 | Store + `/api/memories` + modération + page `/livre-dor` | 02:00 | ⬜ |
| IA-4 | P1 | claude-10 | Streaming SSE, budget de tokens, journal d'audit | 04:00 | ⬜ |
| ARG-1 | P0 | claude-12 | Moteur pur : machine à états 5–8, log-odds, indices textuels et comportementaux | 00:30 | ⬜ |
| ARG-2 | P0 | claude-12 | `/api/detective/turn` + juge LLM + repli hors ligne ; UI `/argus` | 01:30 | ⬜ |
| ARG-3 | P1 | claude-12 | Running gags, contradictions, stratégies, calibration, doc stratégie, 2 procès-verbaux | 05:00 | ⬜ |
| MCP-1 | P0 | claude-9 | `/mcp` Streamable HTTP + stdio, 5 tools dont `propose_future_memory` authentifié et confirmé, README | 01:30 | ⬜ |
| MCP-2 | P1 | claude-9 | Tool `argus_interrogation`, resources, prompt, script vidéo 3 min | 04:30 | ⬜ |
| LIT-1 | P0 | claude-11 | Paquet `litha-coffee-loader` : API + Web Component + `<dialog>` + SVG Litha + reduced motion + `trackFetchProgress` + README | 01:00 | ⬜ |
| LIT-2 | P0 | claude-11 | Intégration musée (3D, attentes IA) + page bac à sable `/cafe-litha` | 02:00 | ⬜ |
| LIT-3 | P1 | claude-11 | Boissons, mousse, son opt-in, < 10 ko gzip, wrappers React/Vue, publication npm, script vidéo 60 s | 05:00 | ⬜ |
| CON-1 | P0 | antigravity-1 | 6 salles, 15 œuvres (≤ 23:30) puis 30 (≤ 01:30), 3 visites, 1 expo éphémère, 2 collections, 20 bluffs | 01:30 | ⬜ |
| CON-2 | P1 | antigravity-1 | 50 œuvres, résumés anglais, glossaire, corrections du fact-checker | 04:30 | ⬜ |
| DOC-1 | P0 | antigravity-2 | Packs de textes JSON (loader, Fortuna, Argus, 404, micro-copie) | 23:30 | ⬜ |
| DOC-2 | P0 | antigravity-2 | README racine, brouillons des guides jury, corps du mail CGI | 02:00 | ⬜ |
| DOC-3 | P1 | antigravity-2 | QA manuelle, captures, relecture, liens, `docs/kaizen.md` | 06:30 | ⬜ |
