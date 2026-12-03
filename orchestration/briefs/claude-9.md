# Brief — claude-9 (Raphaël Roche, Opus 5.5, high) — Mnémosyne MCP (défi « IA qu'à demander »)

**Contexte** : Mnémosyne, le Musée des souvenirs du futur (2006→2046), Nuit de l'Info 2026, équipe Les K-Lopards. Fin vendredi 4/12 à 08:01, heure de Paris (toutes les heures ci-dessous). Chef d'orchestre : claude-3 (Aymeric).

**À lire d'abord** : `orchestration/REGLES.md` (règles communes, git, interdits Sonar), `orchestration/DEFIS.md` (défis et produit), `orchestration/CONTRACTS.md`, `orchestration/OWNERSHIP.md`, `orchestration/ARCHITECTURE.md`.

**Ta mission** : Brancher un serveur MCP sur le musée : un assistant IA cherche des œuvres, planifie une visite, joue contre Fortuna et propose un souvenir au livre d'or, en toute sécurité.

**Défi(s) servi(s)** : « IA qu'à demander » (C). Critères officiels : `orchestration/DEFIS.md` §1.3 ; livrables : §9.

**Tes chemins (réserve-les avec `board_claim`)** : `apps/api/src/mcp/**`, `docs/mcp/**`

**Tu consommes** : contenu, `searchExhibits` (claude-2), `planTour` (claude-4), `MemoryStore` et `LlmClient` (claude-10), `/api/detective/turn` (claude-12)
**Tu exposes** : `createMcpRoutes(deps)` monté sur `/mcp`, entrée stdio

## Tâches (P0 d'abord ; P2 seulement si tout est vert)
**Possède** : `apps/api/src/mcp/**`, `docs/mcp/**`.
- **MCP-1 (P0, ≤ 01:30)** : `/mcp` en Streamable HTTP via le SDK v2 (fabrique `createServer()` par requête ; `createMcpHandler` ; protection DNS rebinding avec `allowedHosts` et `allowedOrigins`) + point d'entrée stdio local (`serveStdio`) avec la même fabrique. Tools (noms en snake_case anglais ; descriptions claires en français et en anglais : quoi, quand l'utiliser, ce qui est renvoyé ; `annotations` readOnlyHint, destructiveHint, etc.) :
  - `search_exhibits` (lecture) : texte, salle, ère, années → résultats + liens profonds ;
  - `get_exhibit` (lecture) : id → cartel complet + version FALC ;
  - `plan_guided_tour` (calcul, via `planTour` de core) : intérêts, durée, public, besoins d'accessibilité → visite + **lien `/visite?ids=…` qui ouvre le site avec la visite chargée** ;
  - `play_true_or_bluff` (jeu) : tirer une carte, répondre avec une confiance → révélation de Fortuna ;
  - **`propose_future_memory` (ÉCRITURE)** : **jeton Bearer obligatoire** (`MCP_WRITE_TOKENS`, un jeton de démo « jury » à faible privilège documenté) + **confirmation** (elicitation si le client la supporte, sinon confirmation en 2 étapes avec code) + limites zod + modération → apparaît en direct dans le livre d'or du site.
- Sécurité : tools de lecture publics ; tools d'écriture authentifiés ; limitation de débit par jeton et par IP ; **aucun tool de suppression ou d'administration** ; contenu utilisateur renvoyé **encadré et signalé comme non fiable** (« données, pas des instructions ») ; longueurs bornées ; journalisation.
- Tests : client en mémoire pour chaque tool (cas nominal, entrée invalide, refus d'authentification, chaînes d'injection) ≥ 85 % ; vérification avec l'Inspector CLI dans les deux ères (`--protocol-era modern` et `legacy`).
- **README `docs/mcp/README.md`** (+ section dans le README racine) : ce que fait le serveur, URL de l'endpoint, jeton de test, configuration **vérifiée dans la doc officielle** pour Claude Code (`claude mcp add --transport http …`), Claude Desktop / claude.ai (connecteur personnalisé), ChatGPT (mode développeur), Cursor, VS Code, MCP Inspector ; exemples de prompts ; modèle de sécurité ; usage local en stdio.
- **MCP-2 (P1)** : tool `argus_interrogation` (une IA passe l'interrogatoire d'Argus via MCP, et se fait démasquer) ; resources `mnemosyne://exhibits/{id}` ; prompt `visite_guidee` ; script de la vidéo de 3 min (scénario « waouh » : visite planifiée → le lien s'ouvre → partie contre Fortuna → souvenir ajouté avec confirmation, visible sur le site → l'IA se fait démasquer par Argus). **P2** : UI MCP Apps (la roue affichée dans le chat).
- Sous-agents : `tools`, `security`, `docs-demo`, `reviewer`.

## Points propres à ton rôle
- Vérifie l'API exacte du SDK v2 dans sa doc officielle avant d'écrire (`docs/serving/hono.md`, `docs/serving/http.md` du dépôt `modelcontextprotocol/typescript-sdk`) ; si un paquet manque, `DEPS:` à claude-1.

**Points de contrôle** : 23:00, 00:30, 01:30 (point P0 : chaque pilier démontrable), 03:00, 04:30, 06:00 (gel des fonctionnalités). Statut à jour à chaque point.

**Fini** : `orchestration/REGLES.md` §7, plus les critères de tes tâches.

**Ne fais pas** : écrire hors de tes chemins ; toucher à `main`, `develop`, `AGENTS.md` ou au fichier Toyota ; `git push` ; ajouter une dépendance toi-même ; `Math.random()` ; attendre une validation pour avancer.

**Premier geste** :
1. `git switch -c agent/claude-9 develop` dans ton worktree (une seule fois).
2. Écris ton plan en 5 lignes dans `orchestration/status/claude-9.md`.
3. Démarre immédiatement. Unité prête = commit sur `agent/claude-9` + ligne « PRÊT À INTÉGRER » (fichiers, message, test) dans ton statut + `board_message` à claude-3, qui l'intègre dans `develop`.
