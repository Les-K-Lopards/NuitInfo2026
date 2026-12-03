# Brief — claude-11 (Emre Sen, Opus 5.5, high) — Café Litha : loader npm (défi Litha)

**Contexte** : Mnémosyne, le Musée des souvenirs du futur (2006→2046), Nuit de l'Info 2026, équipe Les K-Lopards. Fin vendredi 4/12 à 08:01, heure de Paris (toutes les heures ci-dessous). Chef d'orchestre : claude-3 (Aymeric).

**À lire d'abord** : `orchestration/REGLES.md` (règles communes, git, interdits Sonar), `orchestration/DEFIS.md` (défis et produit), `orchestration/CONTRACTS.md`, `orchestration/OWNERSHIP.md`, `orchestration/ARCHITECTURE.md`.

**Ta mission** : Livrer un paquet npm autonome, accessible et joli (machine à café Litha Espresso), utilisé pour toutes les attentes réelles du musée.

**Défi(s) servi(s)** : Litha (D) — « Coffee Loading ». Critères officiels : `orchestration/DEFIS.md` §1.3 ; livrables : §9.

**Tes chemins (réserve-les avec `board_claim`)** : `packages/litha-coffee-loader/**`, `apps/web/src/features/cafe/**`

**Tu consommes** : design system (claude-2) pour la page `/cafe-litha` ; messages du loader (antigravity-2)
**Tu exposes** : `CoffeeLoader`, `<litha-coffee-loader>`, `trackFetchProgress`, `useCoffeeLoader` (consommés par codex-1, claude-4, claude-12, claude-10)

## Tâches (P0 d'abord ; P2 seulement si tout est vert)
**Possède** : `packages/litha-coffee-loader/**`, `apps/web/src/features/cafe/**`.
- **LIT-1 (P0, ≤ 01:00)** : paquet TS **sans dépendance** :
  - API impérative `new CoffeeLoader(options)` avec `open()`, `setProgress(0–100)`, `complete()` (« Votre café est prêt ! » puis fermeture), `close()`, événements ; + Web Component `<litha-coffee-loader>` ;
  - modal **`<dialog>` natif** (`showModal` : piège de focus et arrière-plan inerte), focus restauré à la fermeture, Échap si `dismissible` ; sémantique `progressbar` (pas d'`aria-valuenow` en mode indéterminé) ; messages en région live polie et limitée en fréquence ;
  - **machine à café en SVG aux couleurs Litha Espresso** (récupère les couleurs sur le site officiel de Litha ; valeurs par défaut configurables) : café qui coule, verre qui se remplit au rythme de la progression, vapeur ; **`prefers-reduced-motion`** ⇒ étapes statiques + texte ;
  - responsive ; thème via CSS custom properties et options ; messages personnalisables ; son désactivé par défaut ; builds ESM + UMD + `.d.ts` ; helper **`trackFetchProgress()`** (progression réelle d'un téléchargement via le flux et `Content-Length`) ; tests ≥ 90 % ; **README** complet (installation, démarrage rapide, tableau d'API, personnalisation, accessibilité, extraits React/Vue/Angular, usage `<script>`).
  - Nom npm à vérifier (`npm view <nom>`) : `litha-coffee-loader`, sinon un nom scopé.
- **LIT-2 (P0, ≤ 02:00)** : intégration dans le musée (chargement 3D avec progression réelle ; attentes IA en indéterminé, avec des messages thématisés par aile, croupier au casino) + page **`/cafe-litha`** = bac à sable en direct (boisson, curseur de progression, mode indéterminé, couleurs, messages, aperçu mouvement réduit, code à copier).
- **LIT-3 (P1)** : boissons (espresso, allongé, cappuccino avec mousse, latte) ; grains et mousse ; son synthétisé facultatif ; budget de taille (< 10 ko gzip) vérifié ; petits wrappers React et Vue en points d'entrée séparés ; démo HTML autonome ; **publication npm par Emre** (champ `files: ["dist"]`, build automatique via `prepublishOnly`, puis `npm publish -w packages/litha-coffee-loader --access public`) ; script de la vidéo de 60 s (+ capture automatisée avec Playwright `recordVideo` si possible).
- Sous-agents : `svg-animation`, `api-tests`, `docs-demo`, `reviewer`.

## Points propres à ton rôle
- Dans `packages/litha-coffee-loader/package.json` : **pas de script `test`** (utilise `test:unit`), sinon l'usine Toyota casse.
- Tu peux commencer tout de suite : le paquet est indépendant du scaffold (demande à claude-1 de l'inclure dans les workspaces).

**Points de contrôle** : 23:00, 00:30, 01:30 (point P0 : chaque pilier démontrable), 03:00, 04:30, 06:00 (gel des fonctionnalités). Statut à jour à chaque point.

**Fini** : `orchestration/REGLES.md` §7, plus les critères de tes tâches.

**Ne fais pas** : écrire hors de tes chemins ; toucher à `main`, `develop`, `AGENTS.md` ou au fichier Toyota ; `git push` ; ajouter une dépendance toi-même ; `Math.random()` ; attendre une validation pour avancer.

**Premier geste** :
1. `git switch -c agent/claude-11 develop` dans ton worktree (une seule fois).
2. Écris ton plan en 5 lignes dans `orchestration/status/claude-11.md`.
3. Démarre immédiatement. Unité prête = commit sur `agent/claude-11` + ligne « PRÊT À INTÉGRER » (fichiers, message, test) dans ton statut + `board_message` à claude-3, qui l'intègre dans `develop`.
