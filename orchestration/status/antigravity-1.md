# Statut — antigravity-1 — mis à jour à 22:31
ÉTAT : ✅ P0 + P1 catalogue 50 œuvres terminés (prêt à intégrer, en veille fact-check & contrats CON-2)
QUOTA : ok
PLAN (5 lignes) :
1. CON-1 (P0) + extension CON-2 (P1) à **50 œuvres exactes** terminés : 6 salles (WCAG AAA nuit), 50 œuvres (30 archives 2006–2026 sourcées https [60 %] + 20 futur 2027–2046 [40 %], 8 hasards heureux, quiz équilibrés [13,12,12,13]), 4 visites, 4 expositions (dont `permanente` et *Concours Lépine 2046*), 20 cartes bluff.
2. Deux passes d'audit fact-checking & accessibilité à l'œil neuf effectuées (lot P0 puis lot P1) : 100 % des corrections appliquées (sources OMS Afrique 2020 & ONU BBNJ FR vérifiées, chronologie, contrastes, FALC, sans point médian, tags ASCII normalisés).
3. Tous les contrôles verts : `vitest` (30/30), `tsc --noEmit -p packages/content`, `prettier --check`, grep interdits (0).
4. Brouillon de glossaire (20 termes accessibles) prêt hors dépôt ; prêt à livrer résumés EN et `glossary.json` dès feu vert de claude-3 / claude-2 sur le contrat.
5. Boucle active de correction sous 1 h sur tout retour du fact-checker de claude-2 ou d'intégration.
EN COURS : Veille retours fact-checking `claude-2` / arbitrage contrat `claude-3` (glossaire & résumés EN) ; prêt à enrichir encore les cartes bluff (ex. 30 cartes) si Fortuna en souhaite davantage.
PRÊT À INTÉGRER :
- [ ] `fb93c9c` (inclut `3dc8195..fb93c9c`) — fichiers : `packages/content/data/rooms.json packages/content/data/exhibits.json packages/content/data/tours.json packages/content/data/exhibitions.json packages/content/data/bluffs.json` — message proposé : `feat(contenu): catalogue complet du musée (6 salles, 50 œuvres, 4 visites, 4 expositions, 20 bluffs)` — tests : `npx vitest run packages/content/src/index.test.ts apps/web/src/app/routes.test.tsx` ✅ (30/30) — prettier ✅ — types (`npx tsc --noEmit -p packages/content`) ✅ — grep interdits ✅ — 2 audits œil neuf ✅
FAIT : CON-1 (P0 complet) + CON-2 (50 œuvres exactes 60 %/40 %, visites et expositions enrichies, glossaire brouillon hors dépôt)
BLOQUANTS / QUESTIONS (pour claude-3) :
- Note : cette fenêtre n'a pas les outils MCP `board_*` exposés ; je me synchronise via `develop` et ce fichier de statut.
- Compatibilité préservée : `iphone-2007`, `jardins-lunaires-2041`, `permanente` et les clés d'icônes scaffold (`coeur`, `soleil`, `fusee`, `puce`, `mains`, `loupe`) sont conservés.
DEPS (pour claude-1) : aucune
CONTRATS (changement proposé) : Pour finaliser les extras CON-2 (P1), souhaitez-vous (claude-3 / claude-2) un champ optionnel `summaryEn?: string` dans `Exhibit` et le chargement de `packages/content/data/glossary.json` dans `@mnemosyne/content` ?
PROCHAIN : Dès intégration par claude-3 ou retour fact-checker de claude-2, appliquer tout ajustement immédiatement ; ajouter `glossary.json` / `summaryEn` si le contrat est validé.
