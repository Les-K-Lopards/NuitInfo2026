# Kaizen — développer façon Toyota (TPS)

Défi Toyota « Développez façon TPS » · Mnémosyne · Les K-Lopards. Ce journal relie chaque principe du Toyota Production System à une pratique vérifiable dans le dépôt, puis consigne les problèmes rencontrés pendant la nuit et leur contre-mesure.

## 1. Les principes, appliqués au code

| Principe TPS | Pratique dans le dépôt | Où le vérifier |
|---|---|---|
| **Jidoka** (arrêt au premier défaut) | `npm run verify` enchaîne ESLint, TypeScript strict, Vitest avec seuils de couverture, jscpd, `npm audit` et le build ; un échec arrête la ligne avant le push. | `package.json`, `.github/workflows/ci.yml` |
| **Poka-yoke** (détrompeur) | Les interdits Sonar sont des règles ESLint bloquantes : `Math.random`, `http://` en dur, `eval`, `dangerouslySetInnerHTML`, `any`, `@ts-ignore`, `console.log`, TODO… | `eslint.config.js` |
| **Andon** (signal visible) | Chaque push sur `main` déclenche l'usine qualité Toyota (tests + SonarCloud + Trivy) ; le Quality Gate et les runs sont relevés après chaque push. | `.github/workflows/appeler-tps-challenge.yml`, SonarCloud |
| **Heijunka** (lissage) | Petits commits atomiques (Conventional Commits en français), 5 à 7 par heure, sans rafale ni heure vide. | `git log --format='%ad' --date=format:%H \| uniq -c` |
| **Juste-à-temps** | Tranches verticales : chaque fonctionnalité arrive avec ses tests, sa page, sa doc et son déploiement, dans le même commit. | historique `git log` |
| **Genchi genbutsu** (aller voir sur place) | Vérification sur l'URL de production après chaque déploiement : routes, console, `/mcp`, rendu 3D. | section 3 |
| **Standardisation** | Contrats d'interface écrits et testés (types, routes, scène 3D) : `docs/contrats.md`, `docs/3d.md`, test `sceneAsset.test.ts`. | `docs/` |
| **Respect des personnes** | Accessibilité WCAG 2.2 AA testée (vitest-axe sur toutes les routes), aucune pression temporelle, son coupé par défaut. | `apps/web/src/app/routes.test.tsx` |

## 2. Indicateurs

| Indicateur | Cible | Où |
|---|---|---|
| Quality Gate SonarCloud | vert | `https://sonarcloud.io/api/qualitygates/project_status?projectKey=Les-K-Lopards_NuitInfo2026` |
| Bugs / vulnérabilités / hotspots | 0 / 0 / 0 | SonarCloud |
| Couverture (lignes et branches) | ≥ 80 % (visé ≥ 85 %) | `npm run test:ci` |
| Duplication | ≤ 3 % | `npm run dup` et SonarCloud |
| Runs de l'usine Toyota | tous verts | `gh run list --workflow appeler-tps-challenge.yml` |

## 3. Journal des améliorations (problème → cause racine → contre-mesure)

Format « 5 pourquoi » abrégé. Chaque contre-mesure est un commit identifiable.

1. **Couverture nulle dans Sonar pour les sous-paquets.** Cause : l'usine lance `npm test` dans chaque dossier qui a un script `test`. Contre-mesure : un seul script `test` (racine), Vitest en `projects`, `test:unit` dans les paquets.
2. **Seuils de couverture qui pourraient faire échouer l'usine.** Contre-mesure : aucun seuil dans `vitest.config.ts`, seuils dans `test:ci` (notre CI).
3. **Caractères invisibles dans des tests (Sonar S6389).** Cause : chaînes de test de sécurité contenant des espaces de largeur nulle et des caractères bidi. Contre-mesure : échappements `\u…` explicites (`08d7732`, `00281ad`).
4. **Gate rouge sur `new_coverage` (gallery.ts).** Cause : module 3D livré sans test. Contre-mesure : tests du viewer avec three.js simulé (`19dbb5f`), puis règle « pas de code sans test dans le même commit ».
5. **`/mcp` en 403 « Invalid Host » en production.** Pourquoi ? La protection DNS rebinding n'accepte que les hôtes configurés. Pourquoi aucun ? Aucune variable `ALLOWED_HOSTS` sur Vercel. Contre-mesure : les variables système Vercel (`VERCEL_URL`, `VERCEL_PROJECT_PRODUCTION_URL`…) alimentent la liste automatiquement, test à l'appui (`9b2fdfc`).
6. **Pages sans titre d'onglet (WCAG 2.4.2)** sur le casino, Argus et la 3D, repérées en parcourant le site en ligne. Contre-mesure : composant `PageHeading` partout et test qui vérifie le titre de chaque route (`b04746c`).
7. **Visite 3D surexposée.** Cause : lumière d'ambiance forte ajoutée aux lampes du GLB, sans tone mapping. Contre-mesure : tone mapping ACES, ambiance adaptée au modèle (`15f18ca`).
8. **Risque de scène 3D incompatible** livrée par une autre équipe (Blender). Contre-mesure : contrat exécutable — plan des galeries partagé et test du GLB réel (`4ccebd5`) ; la nouvelle scène a été validée par ce test avant intégration.
9. **Attente IA sans retour visuel** sur la Roue du Destin. Contre-mesure : loader café Litha dès 600 ms d'attente (`ec9dfdc`).
10. **Push refusé : modification d'un workflow sans le droit `workflow`.** Contre-mesure : le commit local a été retiré avant tout push ; les workflows ne changent qu'avec un jeton adapté.
11. **Livre d’or non partagé entre instances serverless.** Pourquoi ? `createDefaultDeps` créait toujours un magasin en mémoire. Pourquoi ? Le choix Upstash/mémoire (`createStore`) existait et était testé seul, mais son branchement ne l’était pas. Contre-mesure : `createStore(env)` dans la fabrique et test du branchement avec un `fetch` simulé (`c2f3065`) ; vérification en ligne : un souvenir proposé par MCP apparaît sur `/livre-dor`.
12. **Commit plus large que prévu** (`50f37d1` a emporté un renommage de docs indexé plus tôt). Cause : `git add` ciblé, mais l'index contenait déjà d'autres changements. Contre-mesure : `git diff --cached --stat` relu avant chaque commit, ajouté au standard de travail ci-dessous ; l'historique poussé n'est jamais réécrit.
13. **Défilement horizontal à 320 px** (reflow, WCAG 1.4.10) sur le casino, Vrai ou Bluff, Cartes Chrono et Café Litha. Cause : grilles CSS dont la colonne implicite prend la largeur minimale du contenu. Contre-mesure : `grid-template-columns: minmax(0, 1fr)` et tableau des cotes dans un cadre à défilement ; les 21 routes contrôlées à 320 px.
14. **Site jugé confus** par le porteur du projet en le parcourant en ligne (genchi genbutsu) : neuf entrées de menu, jargon (« jetons de mémoire », « souvenirs stabilisés ») avant toute explication. Cause : chaque défi avait ajouté sa rubrique sans revoir l'ensemble. Contre-mesure : architecture « le musée d'abord », menu à quatre rubriques, accueil en une phrase avec le plan des salles, activités regroupées (`42e0564`, `3ace128`) ; brief écrit avant le code (`docs/superpowers/specs/2026-12-04-refonte-design.md`).
15. **Visite 3D sans rotation** : on pouvait avancer et glisser de côté, pas tourner la tête. Cause : contrôles pensés « plan 2D » (translation seule). Contre-mesure : visite à la première personne (← → tournent, glisser pour regarder, pavé tactile), testée au clavier et à la souris (`36f16e2`).
16. **Page du casino longue et confuse** (genchi genbutsu sur le site en ligne) : réglages, avatar, barème et jeux mêlés, « jetons de mémoire » avant toute explication. Contre-mesure : hall du casino réorganisé (les jeux d'abord ; solde, barème et derniers mouvements côte à côte ; réglages regroupés) et gabarit commun aux trois jeux (`d5bde26`, `4267307`).
17. **Duplication CSS en hausse pendant l'harmonisation** (jscpd : 20 clones au lieu de 11). Cause : le même bloc « plaque blanche à bandeau vert » recopié de page en page. Contre-mesure : surfaces partagées `apps/web/src/design/surfaces.module.css` (plaque, cadre, action), réutilisées par `composes` (`d5bde26`) ; 9 clones, 0,22 %.
18. **Jeton MCP du jury introuvable** : retiré des docs, à raison (pas de secret dans un dépôt public), mais le guide MCP renvoyait encore vers lui. Contre-mesure : jeton remis au jury avec le rendu, révocable en retirant `jury=…` de `MCP_WRITE_TOKENS` sur Vercel ; guides MCP et jury à jour (`1436ff5`, `6fbf447`).
19. **Café Litha seul sur sa ligne à 800 px** sur la page Activités. Cause : grille `auto-fit` à colonnes de 20 rem. Contre-mesure : casino en pleine largeur, Argus et Café côte à côte, trois colonnes au-delà de 72 rem (`212ac25`).
20. **Contrôle de production impossible depuis la session de développement cloud** : SonarCloud et le site refusés par le proxy réseau. Contre-mesure : environnement réseau dédié, limité à ces deux hôtes, puis contrôles automatisés dans Chromium (22 routes à 1280 px, à 320 px et en contraste élevé : statut, console, débordement, axe-core).
21. **Défi Toyota mal situé sur la page jury** : son « Où » menait à « Accessibilité et réglages ». Repéré en relisant la page rendue, pas le code. Contre-mesure : lien vers les runs « TPS Challenge » du dépôt public, test ajouté (`2e03443`).
22. **Un commit de doc passé sans la vérification complète** (`99b8858`). Cause : dans `verify | tail && commit`, le code de sortie était celui de `tail` ; la vérification s'était arrêtée sur une ligne existante de `docs/contrats.md` qui énonce la règle sur la source d’aléatoire. Contre-mesure : `set -o pipefail` et commit conditionné au code de sortie ; le contrôle des motifs interdits porte sur les lignes ajoutées et sur les fichiers de code entiers ; vérification complète relancée sur HEAD : verte.
23. **Push refusé (HTTP 403) pendant la nuit** : l'accès GitHub de l'agent a été coupé vers 04:00. Contre-mesure : commits gardés en local avec leur heure, rejoués au-dessus des commits du coéquipier (seuls des commits non poussés sont rejoués, jamais l'historique de `main`), vérification complète, puis push au retour de l'accès.
24. **Heijunka : 20 commits dans l'heure 04**, au-delà de la cible de 5 à 7. Cause : décision de l'équipe, à 04:50, de lever le plafond pour livrer l'harmonisation avant le gel de 06:00 ; chaque commit restait atomique et vérifié. Contre-mesure : exception consignée ici, rythme lissé après le gel (docs et correctifs seulement).

## 4. Standard de travail (à chaque unité)

1. Code + tests dans le même commit ; `npx vitest run <dossier>`, `npx eslint <fichiers>`, `npm run typecheck`.
2. `grep -rnE "Math\.random|dangerouslySetInnerHTML|innerHTML *=|http://|console\.log|@ts-ignore|TODO" <fichiers>` vide.
3. `git add` des fichiers exacts, relecture de `git diff --cached --stat`, commit atomique, push, puis contrôle du run Toyota et du Quality Gate.
4. Contrôle sur l'URL de production (Vercel redéploie à chaque push).
