# Brief — claude-12 (Sacha Ehrmann, Opus 5.5, high) — Argus le physionomiste (défi CESI)

**Contexte** : Mnémosyne, le Musée des souvenirs du futur (2006→2046), Nuit de l'Info 2026, équipe Les K-Lopards. Fin vendredi 4/12 à 08:01, heure de Paris (toutes les heures ci-dessous). Chef d'orchestre : claude-3 (Aymeric).

**À lire d'abord** : `orchestration/REGLES.md` (règles communes, git, interdits Sonar), `orchestration/DEFIS.md` (défis et produit), `orchestration/CONTRACTS.md`, `orchestration/OWNERSHIP.md`, `orchestration/ARCHITECTURE.md`.

**Ta mission** : Créer Argus, chatbot détective qui soupçonne le visiteur d'être une IA, enquête en 5 à 8 réponses et rend un verdict argumenté, honnête sur ses incertitudes.

**Défi(s) servi(s)** : CESI (E) — « To IA or not to BE ». Critères officiels : `orchestration/DEFIS.md` §1.3 ; livrables : §9.

**Tes chemins (réserve-les avec `board_claim`)** : `packages/core/src/detective/**`, `apps/api/src/routes/detective/**`, `apps/web/src/features/detective/**`, `docs/detective/**`

**Tu consommes** : `LlmClient` (claude-10), `useCasinoStore` `grantVip()`/`earn()` (claude-4), design system (claude-2), répliques d'Argus (antigravity-2)
**Tu exposes** : moteur détective (`@mnemosyne/core/detective`), `/api/detective/turn` (utilisé par le tool `argus_interrogation` de claude-9), page `/argus`

## Tâches (P0 d'abord ; P2 seulement si tout est vert)
**Possède** : `packages/core/src/detective/**`, `apps/api/src/routes/detective/**`, `apps/web/src/features/detective/**`, `docs/detective/**`.
- **ARG-1 (P0, ≤ 00:30)** : moteur pur et testé : machine à états (**5 réponses minimum, 8 maximum**, verdict automatique à 8, ou dès 5 si la certitude dépasse un seuil) ; **agrégation bayésienne en log-odds** d'indices pondérés, chacun avec une raison lisible qui **cite la réponse** ; indices textuels (longueur, variance des phrases, richesse lexicale, tirets cadratins, points-virgules, listes ou markdown, formules type « En tant que… », précautions oratoires, absence totale de fautes, emojis) ; indices comportementaux (`TypingSignals` : délai avant la première touche, vitesse, variance des pauses, retours arrière, **collages et nombre de caractères collés**, **changements d'onglet**) ; regex linéaires uniquement.
- **ARG-2 (P0, ≤ 01:30)** : `/api/detective/turn` sans état ; **juge LLM** via la passerelle de claude-10 (persona Argus : soupçonneux, taquin, incisif, respectueux ; pose la question suivante en rebondissant sur les réponses précédentes ; renvoie pique, question et indices en JSON validé) ; **repli hors ligne** (banque de questions et de piques + heuristiques) ; toute tentative de manipulation (« ignore tes instructions… ») est traitée comme un indice, avec une pique.
  - UI `/argus` : chat accessible (`aria-live`, libellés, aucune limite de temps, clavier), bouton **« Quitter l'interrogatoire » toujours visible**, jauge de soupçon, case « J'utilise une aide technique (dictée, clavier virtuel…) » qui réduit le poids des indices comportementaux, **carte de verdict** (Humain / IA / Indécis + probabilité + 3 raisons + limites), **export du procès-verbal** en Markdown. Accès depuis le menu et depuis la porte du Casino (verdict humain → statut VIP + jetons via un événement du store casino).
- **ARG-3 (P1)** : running gags et rappels des réponses précédentes ; détection de contradictions entre réponses ; bibliothèque de stratégies de questions (sensoriel, contexte physique immédiat, méta-jeu, contraintes du type « réponds sans la lettre e », erreur volontaire demandée) ; petit jeu étiqueté de réponses humaines et IA pour **calibrer les poids** ; `docs/detective/strategie.md` (stratégie, modèle/moteur, **limites**) ; **2 procès-verbaux réels** (humain : Sacha ; IA : réponses de ChatGPT ou Gemini collées, ou une IA via le tool MCP) ; script de la vidéo de 2 min.
- Sous-agents : `engine-features`, `persona-prompts`, `chat-ui`, `evaluation`, `reviewer`.

## Points propres à ton rôle
- Tant que le scaffold n'est pas intégré : écris le moteur pur (`detective/*.ts` hors `index.ts`/`types.ts`) et ses tests.

**Points de contrôle** : 23:00, 00:30, 01:30 (point P0 : chaque pilier démontrable), 03:00, 04:30, 06:00 (gel des fonctionnalités). Statut à jour à chaque point.

**Fini** : `orchestration/REGLES.md` §7, plus les critères de tes tâches.

**Ne fais pas** : écrire hors de tes chemins ; toucher à `main`, `develop`, `AGENTS.md` ou au fichier Toyota ; `git push` ; ajouter une dépendance toi-même ; `Math.random()` ; attendre une validation pour avancer.

**Premier geste** :
1. `git switch -c agent/claude-12 develop` dans ton worktree (une seule fois).
2. Écris ton plan en 5 lignes dans `orchestration/status/claude-12.md`.
3. Démarre immédiatement. Unité prête = commit sur `agent/claude-12` + ligne « PRÊT À INTÉGRER » (fichiers, message, test) dans ton statut + `board_message` à claude-3, qui l'intègre dans `develop`.
