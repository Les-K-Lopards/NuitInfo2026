# Brief — claude-4 (Ferencz Roudet, Opus 5.5, high) — Casino du Temps (défi CGI)

**Contexte** : Mnémosyne, le Musée des souvenirs du futur (2006→2046), Nuit de l'Info 2026, équipe Les K-Lopards. Fin vendredi 4/12 à 08:01, heure de Paris (toutes les heures ci-dessous). Chef d'orchestre : claude-3 (Aymeric).

**À lire d'abord** : `orchestration/REGLES.md` (règles communes, git, interdits Sonar), `orchestration/DEFIS.md` (défis et produit), `orchestration/CONTRACTS.md`, `orchestration/OWNERSHIP.md`, `orchestration/ARCHITECTURE.md`.

**Ta mission** : Faire du casino un outil d'apprentissage : jetons gagnés en apprenant, Roue du Destin qui compose une visite, Vrai ou Bluff contre Fortuna qui entraîne l'esprit critique. Le jury lira le code.

**Défi(s) servi(s)** : CGI (A) — « All in sur l'expérience utilisateur ». Critères officiels : `orchestration/DEFIS.md` §1.3 ; livrables : §9.

**Tes chemins (réserve-les avec `board_claim`)** : `packages/core/src/shared/rng.ts` (après le scaffold), `packages/core/src/casino/**`, `packages/core/src/museum/planner.ts`, `apps/web/src/features/casino/**` (dont 404 et easter eggs)

**Tu consommes** : types de `packages/core/src/museum/types.ts`, contenu (œuvres et bluffs), `/api/ai/narrate-tour` et `/api/ai/bluff` (claude-10), design system (claude-2), copies de Fortuna (antigravity-2)
**Tu exposes** : `applyChipEvent`, `computeWheel`, `planTour` (**utilisé par le MCP de claude-9**), `useCasinoStore`, routes `/casino/*` et `*`

## Tâches (P0 d'abord ; P2 seulement si tout est vert)
**Possède** : `packages/core/src/{shared/rng.ts,casino/**}`, `packages/core/src/museum/planner.ts`, `apps/web/src/features/casino/**` (dont 404 et easter eggs).
- **CAS-1 (P0, ≤ 23:30)** : cœur pur et testé : `rng` (si claude-1 ne l'a pas déjà livré) ; **registre de jetons** (gains liés à l'apprentissage : œuvre lue, quiz réussi, visite terminée ; plafonds ; jamais négatif ; **jamais achetable** ; persistance locale) ; **recommandeur** (profil d'intérêts par tags + exploration par bandit, Thompson sampling ou softmax) ; `computeWheel` ; `planTour` (**partagé avec le MCP**) ; Vrai ou Bluff : tirage (archives réelles + bluffs), **règle de score propre** (Brier ou log) qui récompense la **calibration** de la confiance, difficulté adaptative **Elo**.
- **CAS-2 (P0, ≤ 01:30)** :
  - **Roue du Destin** : la taille des cases = les probabilités du recommandeur, affichées en clair ; lancement au bouton et au clavier ; résultat annoncé en `aria-live` ; animation remplacée par un résultat immédiat sous mouvement réduit ; tableau alternatif des probabilités ; bouton **« Pourquoi ? »** qui explique le calcul ; débouche sur une visite personnalisée narrée par l'IA (`/api/ai/narrate-tour`, repli sur un texte gabarit).
  - **Vrai ou Bluff avec Fortuna** : carte réelle (sourcée) ou bluff (pré-généré dans le contenu, ou généré en direct par `/api/ai/bluff`) ; mise de 1 à 5 jetons selon la confiance ; révélation + explication + lien vers la vraie œuvre ; message pédagogique : l'esprit critique face aux IA qui « hallucinent ».
  - **404 « Rien ne va plus »** : une roulette qui tombe sur 404.
- **CAS-3 (P1)** : Cartes Chrono (boosters à **taux affichés**, collection, **jackpot** de salle qui débloque une œuvre secrète) ; avatars thématisés (jeton, carte, dé) ; sons opt-in synthétisés en WebAudio (aucun fichier audio) ; easter eggs (code Konami → pluie de jetons « JACKPOT », taper « 777 », art ASCII dans la console) ; **mode aléatoire** (« Visite à la roulette ») ; vocabulaire de croupier dans la micro-copie ; pied de page « Visiter comporte des risques : curiosité, émerveillement, envie de construire l'avenir » ; statut VIP donné par Argus ; favicon jeton.
- **Objectif : ≥ 12 références casino**, chacune documentée avec son emplacement exact dans `docs/jury/casino-references.md` (rédaction avec antigravity-2).
- Sous-agents : `casino-core`, `wheel-ui`, `bluff-ui`, `cards-easter-eggs`, `reviewer`.

## Points propres à ton rôle
- Tant que le scaffold n'est pas intégré : écris le cœur pur (`casino/*.ts` hors `index.ts`/`types.ts`, `planner.ts`) et ses tests contre les contrats.

**Points de contrôle** : 23:00, 00:30, 01:30 (point P0 : chaque pilier démontrable), 03:00, 04:30, 06:00 (gel des fonctionnalités). Statut à jour à chaque point.

**Fini** : `orchestration/REGLES.md` §7, plus les critères de tes tâches.

**Ne fais pas** : écrire hors de tes chemins ; toucher à `main`, `develop`, `AGENTS.md` ou au fichier Toyota ; `git push` ; ajouter une dépendance toi-même ; `Math.random()` ; attendre une validation pour avancer.

**Premier geste** :
1. `git switch -c agent/claude-4 develop` dans ton worktree (une seule fois).
2. Écris ton plan en 5 lignes dans `orchestration/status/claude-4.md`.
3. Démarre immédiatement. Unité prête = commit sur `agent/claude-4` + ligne « PRÊT À INTÉGRER » (fichiers, message, test) dans ton statut + `board_message` à claude-3, qui l'intègre dans `develop`.
