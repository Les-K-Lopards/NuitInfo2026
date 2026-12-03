# Brief — antigravity-1 (Diya Boudraa, Gemini 3.8 Flash) — Contenu du musée (données JSON)

**Contexte** : Mnémosyne, le Musée des souvenirs du futur (2006→2046), Nuit de l'Info 2026, équipe Les K-Lopards. Fin vendredi 4/12 à 08:01, heure de Paris (toutes les heures ci-dessous). Chef d'orchestre : claude-3 (Aymeric).

**À lire d'abord** : `orchestration/REGLES.md` (règles communes, git, interdits Sonar), `orchestration/DEFIS.md` (défis et produit), `orchestration/CONTRACTS.md`, `orchestration/OWNERSHIP.md`, `orchestration/ARCHITECTURE.md`.

**Ta mission** : Écrire le contenu du musée : salles, œuvres réelles et sourcées (2006–2026) et souvenirs du futur (2027–2046), visites, expositions, bluffs.

**Défi(s) servi(s)** : Sujet national. Critères officiels : `orchestration/DEFIS.md` §1.3 ; livrables : §9.

**Tes chemins (réserve-les avec `board_claim`)** : `packages/content/data/*.json` (hors `copy/`)

**Tu consommes** : schéma `Exhibit` et autres types (`orchestration/CONTRACTS.md` §2)
**Tu exposes** : `rooms.json`, `exhibits.json`, `tours.json`, `exhibitions.json`, `bluffs.json`

## Tâches (P0 d'abord ; P2 seulement si tout est vert)
**Possède** : `packages/content/data/*.json` (sauf `copy/`). Utilise l'Agent Manager : un agent par salle.
- **CON-1 (P0, ≤ 23:30, lot 1 = 15 œuvres ; ≤ 01:30 → 30 œuvres)** : 6 salles ; œuvres réparties environ 60 % archives (2006–2026, réelles, **≥ 1 source fiable**) et 40 % futur (2027–2046, fiction plausible et optimiste, clairement signalée, aucune personne réelle vivante créditée) ; **tous les champs du contrat `Exhibit`** (résumé ≤ 280 caractères, histoire de 600 à 1200 caractères, FALC, texte alternatif, motif, quiz) ; 3 visites (« Première visite 20 min », « En famille », « Les hasards heureux ») ; 1 exposition éphémère ; 2 collections insolites (dont « Lépine 2046 ») ; **20 cartes bluff** (fictives, inoffensives, avec démenti) ; frise. Le tout doit passer les tests de validation zod de `packages/content`.
- **CON-2 (P1)** : 50 œuvres ; résumés en anglais ; glossaire. Boucle de vérification avec le fact-checker de claude-2 : toute correction signalée est appliquée dans l'heure.
- Diya est aussi en charge d'actions humaines urgentes (`orchestration/HUMANS.md`).

## Points propres à ton rôle
- Le scaffold de claude-1 crée des JSON minimaux dans `packages/content/data/` : **attends son intégration** (~22:30, claude-3 te prévient) puis `git merge -X ours --no-edit develop` avant d'écrire ces fichiers, pour éviter les conflits. D'ici là : actions humaines de Diya, puis rédaction des œuvres dans un brouillon hors du dépôt.
- Lis `orchestration/REGLES.md` (aussi copié dans `GEMINI.md`).
- **Diya a aussi les actions humaines urgentes** de `orchestration/HUMANS.md` (SonarCloud, inscription Toyota, protection de `main`) : elles passent avant le contenu.
- Commite par lot (une salle = un commit) sur `agent/antigravity-1`.

**Points de contrôle** : 23:00, 00:30, 01:30 (point P0 : chaque pilier démontrable), 03:00, 04:30, 06:00 (gel des fonctionnalités). Statut à jour à chaque point.

**Fini** : `orchestration/REGLES.md` §7, plus les critères de tes tâches.

**Ne fais pas** : écrire hors de tes chemins ; toucher à `main`, `develop`, `AGENTS.md` ou au fichier Toyota ; `git push` ; ajouter une dépendance toi-même ; `Math.random()` ; attendre une validation pour avancer.

**Premier geste** :
1. `git switch -c agent/antigravity-1 develop` dans ton worktree (une seule fois).
2. Écris ton plan en 5 lignes dans `orchestration/status/antigravity-1.md`.
3. Démarre immédiatement. Unité prête = commit sur `agent/antigravity-1` + ligne « PRÊT À INTÉGRER » (fichiers, message, test) dans ton statut + `board_message` à claude-3, qui l'intègre dans `develop`.
