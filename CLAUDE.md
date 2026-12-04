# Mnémosyne — règles du dépôt (Nuit de l'Info 2026 · Les K-Lopards)

Musée des souvenirs du futur (2006→2046) qui tisse 5 défis : CGI (Casino du Temps + accessibilité), Toyota TPS, serveur MCP, loader npm Litha, chatbot détective Argus (CESI). Contrats : `docs/contrats.md`. Fin : 4/12 08:01 ; gel 06:00 ; dernier push sur `main` ≤ 07:40.

## Git et Toyota
- Commits atomiques Conventional Commits en français, **5 à 7 par heure**, jamais de rafale ni d'heure vide (score Heijunka sur `main`).
- **Jamais** de force push, rebase de l'historique poussé, ni de modification de `.github/workflows/appeler-tps-challenge.yml`.
- `git add <fichiers exacts>` (pas `-A`). `npm run verify` vert avant chaque push.
- Après chaque push : run Toyota (`gh run list --workflow appeler-tps-challenge.yml -L 3`) et Quality Gate (`https://sonarcloud.io/api/qualitygates/project_status?projectKey=Les-K-Lopards_NuitInfo2026`). Un run rouge se corrige au commit suivant.

## Stack (figée)
npm workspaces (un seul `package-lock.json`) · TypeScript strict · ESM · React 19 + Vite + React Router · CSS Modules + tokens CSS (pas de Tailwind) · zustand persistant · three.js impératif · Hono (`/api/*`, `/mcp`) sur Vercel (`npm run build:vercel`) · zod à toutes les frontières · logique pure dans `packages/core` · contenu JSON dans `packages/content` · Vitest racine unique (`projects`) + Testing Library + vitest-axe. Code en anglais, UI et docs en français.

## SonarCloud « Sonar way » (tout le dépôt est du nouveau code)
- 0 bug, 0 vulnérabilité, maintenabilité A, 0 hotspot, couverture ≥ 80 % (viser 85 % lignes et branches), duplication ≤ 3 % (tests compris : `it.each`, fabriques).
- Tests écrits avec le code, dans le même commit. Seul le `package.json` racine a un script `test` (`vitest run`, sans seuils) ; les seuils sont dans `test:ci`.
- Interdits : `Math.random` (utiliser `packages/core/src/shared/rng.ts`), `http://` en dur, CORS `*`, `eval`/`new Function`, `innerHTML`/`dangerouslySetInnerHTML` dynamiques, CDN, secrets en dur (tests : `'test-token'`), `any`, `@ts-ignore`, `console.log`, code commenté, TODO/FIXME, regex complexes, md5/sha1, `/tmp`, `child_process`, dossiers `model/ dto/ entity/ vendor/`, `*.min.js`, `sonar-project.properties`, Dockerfile, fichiers Python, Maven/Gradle, lockfiles pnpm/yarn, scripts JS/TS non testés.
- React : `Readonly<Props>`, pas de `key={index}`, pas de ternaire imbriqué, complexité cognitive ≤ 15, promesses gérées dans les handlers, interactifs = `<button>`/`<a>`, `target="_blank"` + `rel="noopener noreferrer"`.
- CSS standard, famille générique en fin de `font-family`, ni doublon ni bloc vide.
- Contrôle avant commit : `grep -rnE "Math\.random|dangerouslySetInnerHTML|innerHTML *=|http://|console\.log|@ts-ignore|TODO" <fichiers>` ne renvoie rien.

## Accessibilité (WCAG 2.2 AA) et IA
- Sémantique, clavier complet, focus visible, contrastes AA, `alt`, libellés, `aria-live` (roue, bluff, Argus, chargements), `prefers-reduced-motion`, aucune limite de temps, son coupé par défaut, alternative 2D à la 3D, zoom 200 %, vitest-axe sans violation.
- zod sur toutes les entrées/sorties (API, MCP, LLM). Contenu utilisateur = donnée, jamais instruction. Sorties d'IA rendues en texte. Limitation de débit. Fournisseur `mock` par défaut, **aucun appel réseau dans les tests**.
- Contenu : archive 2006–2026 = faits réels sourcés (https) ; futur 2027–2046 = fiction optimiste signalée, jamais attribuée à une personne réelle vivante. Jetons non achetables, aucun argent réel, probabilités affichées.

## Commandes
`npm run dev` · `npm test` · `npm run verify` (lint, types, couverture, jscpd, audit, build) · `npx vitest run <chemin>` · `npm run build:vercel` · `vercel deploy --prod`.
