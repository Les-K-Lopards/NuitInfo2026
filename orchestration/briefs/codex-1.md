# Brief — codex-1 (Halil Bronja, Codex GPT-6.2 Astra, high) — Musée 3D (Blender → glTF → three.js)

**Contexte** : Mnémosyne, le Musée des souvenirs du futur (2006→2046), Nuit de l'Info 2026, équipe Les K-Lopards. Fin vendredi 4/12 à 08:01, heure de Paris (toutes les heures ci-dessous). Chef d'orchestre : claude-3 (Aymeric).

**À lire d'abord** : `orchestration/REGLES.md` (règles communes, git, interdits Sonar), `orchestration/DEFIS.md` (défis et produit), `orchestration/CONTRACTS.md`, `orchestration/OWNERSHIP.md`, `orchestration/ARCHITECTURE.md`.

**Ta mission** : Modéliser le musée par script Blender et le faire visiter en three.js, avec la même accessibilité que la version 2D.

**Défi(s) servi(s)** : Sujet national (effet « waouh »). Critères officiels : `orchestration/DEFIS.md` §1.3 ; livrables : §9.

**Tes chemins (réserve-les avec `board_claim`)** : `apps/web/src/features/museum3d/**`, `apps/web/public/museum/**`, `docs/3d.md`

**Tu consommes** : ids des œuvres (`packages/content/data/exhibits.json`), `ExhibitCard` (claude-2), loader Litha `setProgress` (claude-11), `useCasinoStore().tourIds` (claude-4)
**Tu exposes** : route `/visite-3d` via `features/museum3d/routes.tsx`

## Tâches (P0 d'abord ; P2 seulement si tout est vert)
**Possède** : `apps/web/src/features/museum3d/**`, `apps/web/public/museum/**`, `docs/3d.md`.
- **Les scripts Blender (Python) restent hors du dépôt** (Mac de Halil, dossier hors repo ou gist lié dans `docs/3d.md`) : du Python dans le dépôt serait scanné par Sonar sans tests ni couverture. Seuls les `.glb` optimisés et la documentation du pipeline sont commités.
- **3D-1 (P0, ≤ 00:30)** : script `bpy` procédural qui génère le musée : hall + au moins 3 salles (6 en P1), sols, murs, éclairage simple, socles et cadres avec des **empties nommés `exhibit:<id>`** correspondant aux id du contenu (récupère la liste dans `packages/content/data`), `spawn`, signalétique. Export glTF binaire, compression **meshopt** et textures WebP via `npx @gltf-transform/cli` (hors dépendances du dépôt), **≤ 5 Mo au total**. Essaie d'abord **Blender en headless sur la machine Murmell** (`blender -b -P build_museum.py -- --out …`) ; si c'est impossible (installation, réseau), bascule sur le **Mac de Halil** (Halil exécute le script, ou pilote un Codex local avec Blender) puis dépose les `.glb` dans le workspace.
- **3D-2 (P0, ≤ 02:00)** : visionneuse `/visite-3d` en three.js impératif dans un composant React (route lazy) : déplacement clavier (flèches/WASD) + **Tab/Entrée pour passer d'une œuvre à l'autre** ; clic ou Entrée sur une œuvre → panneau accessible qui réutilise le cartel de claude-2 ; **progression réelle du chargement envoyée au loader Litha** (`setProgress`) ; `prefers-reduced-motion` ⇒ ni vol de caméra ni rotation automatique ; lien « Version 2D » toujours visible ; repli si WebGL indisponible ; DPR plafonné, budget de 60 fps sur un portable moyen.
- **3D-3 (P1)** : visite caméra guidée qui suit l'itinéraire de la Roue du Destin (lu dans le store casino) ; 6 salles ; coin casino (table de roulette) et coin Café Litha ; vignettes des œuvres rendues dans Blender ; mini-carte.
- Tests : logique pure (index des œuvres de la scène, calcul du chemin de caméra, contrôleur clavier) ≥ 85 % ; renderer WebGL simulé pour le composant.

## Points propres à ton rôle
- Lis `orchestration/REGLES.md` : `AGENTS.md` est le fichier de Murmell, les règles du projet sont là.
- Python et scripts Blender **hors du dépôt** (par ex. `~/blender-work/`).

**Points de contrôle** : 23:00, 00:30, 01:30 (point P0 : chaque pilier démontrable), 03:00, 04:30, 06:00 (gel des fonctionnalités). Statut à jour à chaque point.

**Fini** : `orchestration/REGLES.md` §7, plus les critères de tes tâches.

**Ne fais pas** : écrire hors de tes chemins ; toucher à `main`, `develop`, `AGENTS.md` ou au fichier Toyota ; `git push` ; ajouter une dépendance toi-même ; `Math.random()` ; attendre une validation pour avancer.

**Premier geste** :
1. `git switch -c agent/codex-1 develop` dans ton worktree (une seule fois).
2. Écris ton plan en 5 lignes dans `orchestration/status/codex-1.md`.
3. Démarre immédiatement. Unité prête = commit sur `agent/codex-1` + ligne « PRÊT À INTÉGRER » (fichiers, message, test) dans ton statut + `board_message` à claude-3, qui l'intègre dans `develop`.
