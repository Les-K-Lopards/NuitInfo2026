# Usine qualité Toyota — règles tirées du code réel du défi

> Extrait du plan du chef d'orchestre. Dans Murmell, « develop » est intégrée par claude-3 à partir des branches `agent/<id>` (voir `REGLES.md` §1).

Le dépôt du défi est public : `github.com/Haingue/nuitdelinfo2026` (dossiers `quality_factory/`, `scoring/`, `.github/workflows/quality.yml`). Ce qui suit vient de ce code. Relis-le si un doute apparaît.

### 4.1 Ce que fait réellement le workflow à chaque push sur `main`
- **Conformité** : ton fichier `.github/workflows/<nom>.yml` est comparé (SHA-256 après normalisation des fins de ligne et espaces) au bloc d'appel enregistré dans `teams/<slug>.yml`, puis l'empreinte d'identité et la clé d'organisation SonarCloud sont vérifiées.
- **Tests** : l'usine détecte **chaque `package.json` qui a un script `test`** (hors `node_modules`, `dist`, `build`, dossiers en `.`). Dans CE dossier, elle lance **`npm ci`** (il faut un `package-lock.json` à cet endroit ; timeout 300 s), puis **`npm test -- --coverage --coverage.provider=v8 --coverage.reporter=lcov --coverage.reportOnFailure --coverage.reportsDirectory=…`** (timeout 300 s, `CI=true`). Elle détecte aussi Python si un fichier `test_*.py` ou `*_test.py` existe, et Java si un `pom.xml` ou un fichier Gradle existe. Un test en échec → run rouge.
  - ⇒ **Un seul projet Node pour l'usine** : le `package.json` **racine** porte `"test": "vitest run"` et Vitest racine exécute tous les workspaces. **Aucun script `test` dans les sous-packages** (utiliser `test:unit` au besoin). Sinon `npm ci` échoue dans le sous-dossier sans lockfile, et les chemins LCOV relatifs au sous-dossier ne correspondent plus pour Sonar (0 % de couverture).
  - ⇒ **Aucun fichier de test Python, aucun pom.xml/Gradle, aucun lockfile pnpm/yarn.**
  - ⇒ `npm test` doit passer en **moins de 5 min**, **sans réseau ni secret** ; `npm ci` aussi (pas de puppeteer ni de postinstall lourd).
  - ⇒ **Pas de seuils de couverture dans `vitest.config.ts`** (ils feraient échouer le run Toyota). Les seuils sont imposés par notre script `test:ci`, dans notre CI.
- **Scan Sonar** : `sonar.sources=.` (tout le dépôt). Exclusions forcées et non modifiables : `**/*.min.js, **/vendor/**, **/dist/**, **/node_modules/**, coverage-artifacts/**, **/dto/**, **/entity/**, **/model/**`. Exclusions de couverture : `**/*.test.*, **/*.spec.*, **/test/**, **/tests/**`. Aucun `sonar.tests` n'est déclaré, donc **les fichiers de test sont analysés comme du code source** (leurs problèmes et leur duplication comptent ; seule leur couverture est exclue). **Tout fichier source absent du rapport LCOV compte à 0 % de couverture** (y compris les configs et les scripts utilitaires).
- **Clé du projet SonarCloud attendue** : `Les-K-Lopards_NuitInfo2026` (nom complet du dépôt, `/` remplacé par `_`).
- **Supply chain** : **Trivy** (vulnérabilités et **secrets**, HIGH/CRITICAL) sur tout le dépôt.
- **Rythme** : comptage des commits (≥ 20).

### 4.2 Quality Gate « Sonar way » (SonarQube Cloud, non modifiable en plan gratuit)
Conditions sur le **nouveau code** : fiabilité **A (0 bug)**, sécurité **A (0 vulnérabilité)**, maintenabilité **A**, **100 % des Security Hotspots revus**, **couverture ≥ 80 %**, **duplication ≤ 3 %**. Le nouveau code part de la première analyse : **considère que tout le code de la nuit est du nouveau code**.
⇒ **Les tests s'écrivent en même temps que le code, dans la même unité de commit.** Vise **≥ 85 % de couverture par module** pour compenser les fichiers d'amorçage et de config peu testables. Couverture Sonar = lignes **et** branches : teste aussi les branches.

### 4.3 Playbook Sonar (pièges typiques du code généré par IA)
- **`Math.random()` est interdit**, tests compris (Security Hotspot S2245 : fatal pour un thème casino). Tout l'aléatoire passe par `packages/core/src/shared/rng.ts`.
- Pas d'URL `http://` en dur (S5332) : HTTPS ou variables d'environnement. Pas de CORS `*` (S5122) : liste blanche. Pas d'`eval` ni de `new Function` (S1523), pas de `child_process` dans le code applicatif, pas de `/tmp` (S5443), pas de md5/sha1 (S4790).
- **Regex simples et linéaires** (S5852, ReDoS), en particulier pour l'analyse de texte d'Argus.
- **Aucun secret en dur** (S2068/S6418), même factice et réaliste dans les tests : utiliser `'test-token'`. Trivy scanne aussi les secrets.
- **Aucun `<script>` ou `<link>` vers un CDN** (S5725) : tout est bundlé. `target="_blank"` ⇒ `rel="noopener noreferrer"`. **Jamais `innerHTML` ni `dangerouslySetInnerHTML` avec du contenu dynamique** (XSS, surtout la sortie d'un LLM) : rendu texte, ou DOMPurify si indispensable.
- React : props en `Readonly<Props>` (S6759), pas de clé = index de tableau (S6479), pas de ternaires imbriqués (S3358), **complexité cognitive ≤ 15** (S3776), pas d'import ou de variable inutilisés, pas de code commenté (S125), pas de `catch` vide, promesses gérées (S6544 : pas de fonction async passée directement à `onClick` sans gestion), éléments interactifs = `<button>`/`<a>` avec équivalent clavier (S6848, S1082).
- CSS : CSS standard uniquement (pas d'`@apply`, `@tailwind`, `@theme`, `composes`), **toujours une famille générique en fin de `font-family`** (S4649), pas de propriété ou sélecteur dupliqué, pas de bloc vide. HTML : `<html lang="fr">`, `<title>`, `alt` partout, **zoom jamais désactivé**.
- **Duplication (tests compris)** : `it.each`/`describe.each`, fabriques de données, helpers partagés. Le code commun va dans `packages/core` ou `apps/web/src/design` : jamais de copier-coller entre features.
- Pas de Dockerfile. S'il en faut un : utilisateur non-root, `npm ci --ignore-scripts`, `COPY` explicites.
- Notre `ci.yml` : `permissions: contents: read`, actions **épinglées par SHA de commit**, jamais `${{ github.event.* }}` interpolé dans un `run:`.
- **Pas de scripts utilitaires JS/TS non testés dans le dépôt** (ils comptent à 0 %) : préférer la config ESLint et les scripts npm.
- **Poka-yoke local** : ces interdits sont encodés en règles ESLint (`no-restricted-properties` pour `Math.random`, `no-restricted-syntax` pour les littéraux `http://`, `no-eval`, `no-new-func`, `react/no-danger`, `no-console`, `@typescript-eslint/no-explicit-any`, `@typescript-eslint/ban-ts-comment`, `no-warning-comments`) + sonarjs + jsx-a11y.
- Un hotspot inévitable (même dans le fichier d'appel Toyota) est **revu par un humain admin SonarCloud** (statut « Safe » + justification). C'est une revue, pas une exclusion.

### 4.4 Le barème réel (`scoring/scoring.py`) et ce qu'on en déduit
- **Qualité (60)** : gate vert 20 + maintenabilité A 15 + sécurité A 10 + couverture globale ≥ 60 % 10 + 0 vulnérabilité haute/critique 5.
- **Pente (20)** = (qualité finale − qualité au premier snapshot) / 30 × 20, plafonnée à 20 : il faut **progresser jusqu'au bout et finir à 60/60**.
- **Heijunka (10)** = entropie de Shannon normalisée de la répartition **horaire** des commits (date d'auteur) sur `main` depuis l'ouverture de la fenêtre. ⇒ **5 à 7 commits par heure, chaque heure**, de maintenant jusqu'à 07:40. Jamais de rafale (> 10/h), jamais d'heure à 1 ou 2 commits. Petits commits atomiques par unité fonctionnelle.
- **Résilience (10)** = 2,5 points par run rouge ramené au vert ; **+5 si aucun run rouge** ; **−10 si le gate est rouge au dernier scan** ; **−5 si le dernier batch est en baisse par rapport au précédent**. ⇒ Objectif : **jamais rouge**. Si ça arrive, **correction au commit suivant en moins de 15 min**. **Dernier commit ≤ 07:40**, uniquement des changements sûrs (docs) dans la dernière heure, pour que les derniers batchs soient identiques.
- Éligibilité : ≥ 20 commits depuis l'ouverture de la fenêtre **et** gate vert à la fin.

### 4.5 Flux git et protection de `main`
- `develop` = branche d'intégration dans l'arbre Murmell (toi seul y commites). **Une unité prête = un commit.** Conventional Commits, description en français, avec trailer `Agent: claude-N` (et `Co-authored-by:` de l'humain propriétaire si son e-mail GitHub est connu) :
  `feat(casino): roue du destin pondérée par le recommandeur`
- `main` protégée : **PR obligatoire**, **check requis = job `verify` de notre `ci.yml`** (puis, en P1, le check « SonarCloud Code Analysis » de l'analyse de PR), pas de force push, pas de suppression. Méthode de merge : **« Create a merge commit »** (garde les commits et leurs dates d'auteur). N'active pas l'exigence « branche à jour » (strict).
- **Toutes les 20 à 30 min** : `git push origin develop` → `ci.yml` verte → `gh pr create --base main --head develop --fill` → `gh pr merge --merge --auto` → run Toyota → contrôle du gate. Inutile de resynchroniser `develop` avec `main` : la PR suivante repart naturellement du dernier point de merge.
- Sans `gh` : Aymeric merge les PR dans l'interface GitHub. Dernier recours : push direct d'un admin (bypass), seulement après un `npm run verify` vert.
- **Jamais** de force push, de rebase d'historique poussé, ni de réécriture de `main`. Une correction se fait par un nouveau commit ou par `git revert`.

### 4.6 Séquence exacte de mise en place
1. **(Diya, propriétaire de l'org)** sonarcloud.io → connexion GitHub → importer l'org et le dépôt → noter la **clé d'organisation** (dans l'URL `sonarcloud.io/<clé>`) → **désactiver « Automatic Analysis »** (Projet → Administration → Analysis Method ; sinon chaque scan échoue) → vérifier que la clé du projet est `Les-K-Lopards_NuitInfo2026` (sinon Administration → Update Key).
2. **(Diya)** My Account → Security → générer un token → GitHub : Settings → Secrets and variables → Actions → secret **`SONAR_TOKEN`**.
3. **(Diya)** Issue d'inscription : `https://github.com/Haingue/nuitdelinfo2026/issues/new?template=inscription.yml` (nom d'équipe unique, ex. « Les K-Lopards » ; URL du dépôt ; clé d'org SonarCloud). **Nom d'équipe en ASCII uniquement, sans accents ni caractères spéciaux** : le bot (bash, par octets) et le contrôle de conformité (Python, par caractères) ne calculent pas le même slug pour un caractère accentué, et le contrôle échoue ensuite. Attendre le commentaire « ✅ Inscription validée » du bot.
4. **(toi)** Génère le fichier d'appel **byte pour byte** depuis le fichier d'équipe, pour éviter toute erreur de copier-coller (le slug = nom d'équipe en minuscules, chaque caractère hors `[a-z0-9-]` remplacé par `-`) :
   `curl -s https://raw.githubusercontent.com/Haingue/nuitdelinfo2026/main/teams/<slug>.yml | awk 'f && /^# === FIN DU FICHIER/{exit} f{print} /^# === FICHIER D.APPEL/{f=1}' > .github/workflows/appeler-tps-challenge.yml`
   Compare-le au bloc du commentaire du bot. **Plus jamais modifié ensuite.**
5. **Premier push sur `main`** (avant la protection) : `git push origin develop:main` avec le scaffold, le fichier d'appel et des tests verts. Vérifie le premier run Toyota et le leaderboard (`haingue.github.io/nuitdelinfo2026`, données : `raw.githubusercontent.com/Haingue/nuitdelinfo2026/main/data/leaderboard.json`). Tant que le fichier d'appel n'existe pas (inscription en attente), ne pousse rien sur `main` : continue à commiter sur `develop`, les commits compteront une fois mergés.
6. Dès que `ci.yml` a tourné une fois (sur `develop`), **Diya active la protection de `main`** (§4.5) et l'option « Allow auto-merge ».
7. Les 10 membres sont collaborateurs ou membres de l'org.

### 4.7 Surveillance (API publiques, sans authentification pour un projet public)
- Gate : `https://sonarcloud.io/api/qualitygates/project_status?projectKey=Les-K-Lopards_NuitInfo2026`
- Mesures : `https://sonarcloud.io/api/measures/component?component=Les-K-Lopards_NuitInfo2026&metricKeys=new_coverage,new_duplicated_lines_density,new_reliability_rating,new_security_rating,new_maintainability_rating,new_security_hotspots_reviewed,coverage,duplicated_lines_density,security_rating,sqale_rating`
- Problèmes : `https://sonarcloud.io/api/issues/search?componentKeys=Les-K-Lopards_NuitInfo2026&resolved=false&inNewCodePeriod=true&ps=100`
- Hotspots : `https://sonarcloud.io/api/hotspots/search?projectKey=Les-K-Lopards_NuitInfo2026&status=TO_REVIEW`
- Runs : `gh run list --workflow appeler-tps-challenge.yml -L 5`, ou `https://api.github.com/repos/Les-K-Lopards/NuitInfo2026/actions/runs?branch=main&per_page=5`
