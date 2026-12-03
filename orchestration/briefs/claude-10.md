# Brief — claude-10 (Muhammed Erdal, Opus 5.5, high) — IA backend, sécurité, livre d'or

**Contexte** : Mnémosyne, le Musée des souvenirs du futur (2006→2046), Nuit de l'Info 2026, équipe Les K-Lopards. Fin vendredi 4/12 à 08:01, heure de Paris (toutes les heures ci-dessous). Chef d'orchestre : claude-3 (Aymeric).

**À lire d'abord** : `orchestration/REGLES.md` (règles communes, git, interdits Sonar), `orchestration/DEFIS.md` (défis et produit), `orchestration/CONTRACTS.md`, `orchestration/OWNERSHIP.md`, `orchestration/ARCHITECTURE.md`.

**Ta mission** : Fournir une passerelle LLM sûre, avec un mock déterministe, aux autres features, et le livre d'or modéré.

**Défi(s) servi(s)** : CGI (IA utile) + CESI + MCP (sécurité) + national (livre d'or). Critères officiels : `orchestration/DEFIS.md` §1.3 ; livrables : §9.

**Tes chemins (réserve-les avec `board_claim`)** : `apps/api/src/{llm,security,store}/**`, `apps/api/src/routes/{ai,memories}/**`, `apps/web/src/features/memories/**`, `docs/ia.md`

**Tu consommes** : contenu (`getExhibit`), types du musée, design system (claude-2)
**Tu exposes** : `LlmClient` / `createLlm` / `registerMock` (consommés par claude-12 et claude-9), `MemoryStore` (consommé par claude-9), routes `/api/ai/*`, `/api/memories`, page `/livre-dor`

## Tâches (P0 d'abord ; P2 seulement si tout est vert)
**Possède** : `apps/api/src/{llm,security,store}/**`, `apps/api/src/routes/{ai,memories}/**`, `apps/web/src/features/memories/**`, `docs/ia.md`.
- **IA-1 (P0, ≤ 00:30)** : passerelle LLM (chat completions compatibles OpenAI via `fetch`, timeout 20 s, 1 nouvel essai, `max_tokens` borné, **mode JSON + validation zod + 1 tentative de réparation**, cache des requêtes identiques) ; fournisseur **mock déterministe** (crédible, utilisé par défaut sans clé) ; prompts système par fonctionnalité dans des fichiers dédiés ; `/api/health` et `/api/ai/status`.
- **IA-2 (P0, ≤ 01:30)** : `/api/ai/narrate-tour`, `/api/ai/bluff`, `/api/ai/explain` (niveaux enfant / FALC / expert) ; **limitation de débit par IP**, taille des charges utiles bornée, validation zod ; **défenses contre l'injection de prompt** (contenu utilisateur délimité et étiqueté non fiable, jamais concaténé aux instructions, sorties validées par schéma, jamais de HTML) ; erreurs en français.
- **IA-3 (P0, ≤ 02:00)** : store (interface + implémentation mémoire + Upstash Redis REST si les variables existent) ; `/api/memories` (GET des souvenirs publiés ; POST → en attente → **modération** par règles + LLM → publié ou rejeté) ; page `/livre-dor` (liste + formulaire accessible).
- **IA-4 (P1)** : streaming SSE de la narration ; garde de budget de tokens ; journal d'audit ; mise à disposition de la passerelle pour Argus (claude-12).
- Sous-agents : `gateway`, `endpoints`, `security-red-team` (injections, jailbreaks, charges XSS, entrées géantes), `reviewer`.

## Points propres à ton rôle
- Publie l'interface `LlmClient` le plus tôt possible (claude-12 et claude-9 en dépendent) : un premier commit avec l'interface + le mock vaut mieux qu'une passerelle complète tardive.
- Muhammed fournit la clé LLM : jamais dans un fichier, seulement dans l'environnement.

**Points de contrôle** : 23:00, 00:30, 01:30 (point P0 : chaque pilier démontrable), 03:00, 04:30, 06:00 (gel des fonctionnalités). Statut à jour à chaque point.

**Fini** : `orchestration/REGLES.md` §7, plus les critères de tes tâches.

**Ne fais pas** : écrire hors de tes chemins ; toucher à `main`, `develop`, `AGENTS.md` ou au fichier Toyota ; `git push` ; ajouter une dépendance toi-même ; `Math.random()` ; attendre une validation pour avancer.

**Premier geste** :
1. `git switch -c agent/claude-10 develop` dans ton worktree (une seule fois).
2. Écris ton plan en 5 lignes dans `orchestration/status/claude-10.md`.
3. Démarre immédiatement. Unité prête = commit sur `agent/claude-10` + ligne « PRÊT À INTÉGRER » (fichiers, message, test) dans ton statut + `board_message` à claude-3, qui l'intègre dans `develop`.
