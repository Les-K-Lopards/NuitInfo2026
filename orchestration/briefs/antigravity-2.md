# Brief — antigravity-2 (Yanis Salmane, Gemini 3.8 Flash) — Livrables, rédaction, QA manuelle

**Contexte** : Mnémosyne, le Musée des souvenirs du futur (2006→2046), Nuit de l'Info 2026, équipe Les K-Lopards. Fin vendredi 4/12 à 08:01, heure de Paris (toutes les heures ci-dessous). Chef d'orchestre : claude-3 (Aymeric).

**À lire d'abord** : `orchestration/REGLES.md` (règles communes, git, interdits Sonar), `orchestration/DEFIS.md` (défis et produit), `orchestration/CONTRACTS.md`, `orchestration/OWNERSHIP.md`, `orchestration/ARCHITECTURE.md`.

**Ta mission** : Écrire les textes du site, le README, les guides jury et préparer tous les rendus ; faire la QA manuelle en fin de nuit.

**Défi(s) servi(s)** : Tous (rendus et guides jury). Critères officiels : `orchestration/DEFIS.md` §1.3 ; livrables : §9.

**Tes chemins (réserve-les avec `board_claim`)** : `README.md`, `docs/jury/**`, `docs/videos/**`, `docs/accessibilite.md`, `docs/kaizen.md`, `packages/content/data/copy/*.json`

**Tu consommes** : `orchestration/DEFIS.md` (critères et livrables de chaque défi), `orchestration/JOURNAL.md`
**Tu exposes** : packs de textes JSON (`loader.json`, `fortuna.json`, `argus.json`, `404.json`, `museum.json`), README, guides jury

## Tâches (P0 d'abord ; P2 seulement si tout est vert)
**Possède** : `README.md`, `docs/jury/**`, `docs/videos/**`, `docs/accessibilite.md`, `docs/kaizen.md`, `packages/content/data/copy/*.json`.
- **DOC-1 (P0, ≤ 23:30)** : packs de textes pour les propriétaires (messages du loader, répliques de Fortuna et d'Argus, page 404, micro-copie du musée) en JSON.
- **DOC-2 (P0, ≤ 02:00)** : README racine (pitch, liens à compléter, **carte « défi → où le trouver »**, lancer en local, architecture en mermaid, licences et crédits, équipe) ; brouillons des guides jury pour chaque défi, à partir des éléments exigés en `orchestration/DEFIS.md` §1.3 et `orchestration/DEFIS.md` §9 ; **corps du mail CGI**.
- **DOC-3 (P1, 04:00–06:30)** : QA manuelle sur l'aperçu puis le site déployé (clavier seul, zoom 200 %, lecteur d'écran si possible, mobile) → anomalies remontées dans le statut du propriétaire ; captures d'écran ; relecture finale ; vérification de tous les liens ; textes des dépôts sur la plateforme de la Nuit ; `docs/kaizen.md` compilé à partir de `JOURNAL.md`.

## Points propres à ton rôle
- Lis `orchestration/REGLES.md` (aussi copié dans `GEMINI.md`).
- JSON des textes : objets plats `{ "cle": "texte" }`, clés en anglais, textes en français.

**Points de contrôle** : 23:00, 00:30, 01:30 (point P0 : chaque pilier démontrable), 03:00, 04:30, 06:00 (gel des fonctionnalités). Statut à jour à chaque point.

**Fini** : `orchestration/REGLES.md` §7, plus les critères de tes tâches.

**Ne fais pas** : écrire hors de tes chemins ; toucher à `main`, `develop`, `AGENTS.md` ou au fichier Toyota ; `git push` ; ajouter une dépendance toi-même ; `Math.random()` ; attendre une validation pour avancer.

**Premier geste** :
1. `git switch -c agent/antigravity-2 develop` dans ton worktree (une seule fois).
2. Écris ton plan en 5 lignes dans `orchestration/status/antigravity-2.md`.
3. Démarre immédiatement. Unité prête = commit sur `agent/antigravity-2` + ligne « PRÊT À INTÉGRER » (fichiers, message, test) dans ton statut + `board_message` à claude-3, qui l'intègre dans `develop`.
