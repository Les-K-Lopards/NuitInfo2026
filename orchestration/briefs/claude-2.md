# Brief — claude-2 (Nathan Schmitt, Opus 5.5, high) — Musée (front principal), design system, accessibilité

**Contexte** : Mnémosyne, le Musée des souvenirs du futur (2006→2046), Nuit de l'Info 2026, équipe Les K-Lopards. Fin vendredi 4/12 à 08:01, heure de Paris (toutes les heures ci-dessous). Chef d'orchestre : claude-3 (Aymeric).

**À lire d'abord** : `orchestration/REGLES.md` (règles communes, git, interdits Sonar), `orchestration/DEFIS.md` (défis et produit), `orchestration/CONTRACTS.md`, `orchestration/OWNERSHIP.md`, `orchestration/ARCHITECTURE.md`.

**Ta mission** : Construire le musée lui-même (hall, salles, cartels, frise, visites) et le design system accessible dont tout le monde dépend. Publie les tokens tôt.

**Défi(s) servi(s)** : Sujet national + CGI (accessibilité). Critères officiels : `orchestration/DEFIS.md` §1.3 ; livrables : §9.

**Tes chemins (réserve-les avec `board_claim`)** : `apps/web/src/{app,design,lib}/**`, `apps/web/src/features/{museum,a11y,jury}/**`, `packages/content/src/**`, `packages/core/src/museum/{search,timeline,index}.ts`

**Tu consommes** : contenu de `@mnemosyne/content` (antigravity-1), `useCasinoStore` (claude-4) pour les jetons de l'en-tête et `earn()`, `/api/ai/explain` (claude-10), loader Litha (claude-11)
**Tu exposes** : design tokens et composants (`apps/web/src/design`), `ExhibitCard`, `useA11yStore`, lecteur `/visite?ids=…`, `searchExhibits`, `buildTimeline`, chargeur de contenu

## Tâches (P0 d'abord ; P2 seulement si tout est vert)
**Possède** : `apps/web/src/{app,design,lib}/**`, `features/{museum,a11y,jury}/**`, `packages/content/src/**`, `packages/core/src/museum/{search,timeline}.ts`.
- **MUS-1 (P0, ≤ 22:45)** : design tokens (palette nuit et or en écho à l'affiche 2026, **contrastes AA vérifiés**, thème contraste élevé, typographie, espacements, durées d'animation neutralisées sous `prefers-reduced-motion`) ; composants de base (Button, Card, Dialog, Tabs, SkipLink, VisuallyHidden, LiveRegion, Tag) ; layout (en-tête avec emplacement « jetons » branché sur le store casino, navigation, pied de page). **Publie les tokens tôt** : tout le monde en dépend.
- **MUS-2 (P0, ≤ 01:30)** : Hall (récit, 3 entrées : visite libre, Roue du Destin, visite 3D) ; 6 salles ; **cartel d'œuvre** (résumé, histoire, impact, personnes, sources, bascule FALC, **lecture audio** via Web Speech API, **illustration SVG générative** déterministe à partir de l'id et du motif, quiz qui rapporte des jetons) ; **frise 2006→2046** (liste ou tableau accessible + vue visuelle ; archives et futur clairement distingués) ; recherche et filtres ; visites guidées prédéfinies en mode pas-à-pas (et lecteur de `/visite?ids=…` utilisé par la Roue et le MCP) ; exposition éphémère et collections insolites ; **réglages d'accessibilité persistants** (taille du texte, contraste élevé, lecture facilitée avec espacements et interlignage, animations réduites, FALC par défaut, audio) ; page déclaration d'accessibilité et crédits/licences ; focus et annonce du titre à chaque changement de route.
- **MUS-3 (P1)** : page `/jury` ; profil visiteur (indice de mémoire, favoris) ; onboarding ; styles d'impression ; i18n EN légère (P2).
- Sous-agents : `design-system`, `pages-salles-cartels`, `frise-visites`, `a11y-settings`, **`fact-checker`** (vérifie chaque fait des œuvres « archives » avec des sources web et renvoie les corrections à antigravity-1), `reviewer`.
- Fini spécifique : 0 violation axe par page testée ; parcours complet au clavier seul ; zoom 200 % sans perte ; Lighthouse accessibilité ≥ 95 (contrôle P1).

## Points propres à ton rôle
- Le fact-checker renvoie ses corrections à antigravity-1 par `board_message`.
- Tant que le scaffold n'est pas intégré, travaille les tokens CSS, les composants et `search.ts`/`timeline.ts` (fichiers que le scaffold ne crée pas).

**Points de contrôle** : 23:00, 00:30, 01:30 (point P0 : chaque pilier démontrable), 03:00, 04:30, 06:00 (gel des fonctionnalités). Statut à jour à chaque point.

**Fini** : `orchestration/REGLES.md` §7, plus les critères de tes tâches.

**Ne fais pas** : écrire hors de tes chemins ; toucher à `main`, `develop`, `AGENTS.md` ou au fichier Toyota ; `git push` ; ajouter une dépendance toi-même ; `Math.random()` ; attendre une validation pour avancer.

**Premier geste** :
1. `git switch -c agent/claude-2 develop` dans ton worktree (une seule fois).
2. Écris ton plan en 5 lignes dans `orchestration/status/claude-2.md`.
3. Démarre immédiatement. Unité prête = commit sur `agent/claude-2` + ligne « PRÊT À INTÉGRER » (fichiers, message, test) dans ton statut + `board_message` à claude-3, qui l'intègre dans `develop`.
