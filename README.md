# Mnémosyne — le Musée des souvenirs du futur (2006 → 2046)

> Nuit de l'Info 2026 · équipe **Les K-Lopards** · sujet national « Créer votre musée des réussites de l'Humanité ».

Un musée en ligne des réussites de l'humanité : de vraies réussites de 2006 à 2026, chacune avec ses sources, puis des souvenirs d'un futur possible jusqu'en 2046, une fiction toujours signalée comme telle. On le visite en 2D ou en 3D, à la première personne, au clavier, à la souris ou au doigt. Le récit : projetés en 2046 par une obscure IA, nous sommes revenus en 2026 avec des souvenirs du futur qui s'effacent, et le musée Mnémosyne les garde.

- **Site en ligne : <https://mnemosyne-klopards.vercel.app>** (guide rapide du jury : [`/jury`](https://mnemosyne-klopards.vercel.app/jury))
- **Serveur MCP** : `https://mnemosyne-klopards.vercel.app/mcp` ([guide](docs/mcp/README.md))
- **Paquet npm** : [`litha-coffee-machine-loader`](https://www.npmjs.com/package/litha-coffee-machine-loader) ([README](packages/litha-coffee-loader/README.md))
- **Qualité** : [SonarCloud `Les-K-Lopards_NuitInfo2026`](https://sonarcloud.io/project/overview?id=Les-K-Lopards_NuitInfo2026) · usine Toyota TPS à chaque push sur `main`

## Le musée

50 œuvres réparties en 6 salles : **30 réussites réelles de 2006 à 2026**, chacune sourcée (liens https), et **20 souvenirs du futur de 2027 à 2046**, fictions optimistes clairement signalées et jamais attribuées à une personne réelle vivante.

Le menu a quatre rubriques : **Le musée**, **Visite 3D**, **Activités** et **Livre d'or**. Les outils (recherche, frise, réglages d'accessibilité, progression, crédits, espace jury) sont dans le pied de page.

| Rubrique | Ce qu'on y trouve | Adresses |
|---|---|---|
| Accueil | le musée en une phrase, l'entrée en 3D et le plan des six salles | `/` |
| Le musée | salles, fiches d'œuvre (cartel complet, version FALC, lecture audio, quiz), frise 2006 → 2046, visites guidées, expositions, recherche | `/salles`, `/salles/:roomId`, `/oeuvres/:exhibitId`, `/frise`, `/visites`, `/visite`, `/expositions/:id`, `/recherche` |
| Visite 3D | visite à la première personne (three.js, scène Blender) et son alternative 2D | `/visite-3d` |
| Activités | Casino du Temps (Roue du Destin, Vrai ou Bluff, Cartes Chrono), Argus le détective, Café Litha | `/activites`, `/casino`, `/casino/roue`, `/casino/vrai-ou-bluff`, `/casino/cartes`, `/argus`, `/cafe-litha` |
| Livre d'or | souvenirs des visiteurs, modérés, proposés aussi par les assistants IA (MCP) | `/livre-dor` |
| Pied de page | accessibilité et réglages, progression, crédits, guide du jury | `/accessibilite`, `/profil`, `/credits`, `/jury` |

## Les cinq défis, tissés dans le musée

| Défi | Dans le musée | Dossier |
|---|---|---|
| **CGI** — Casino du Temps et accessibilité | Roue du Destin qui compose une visite (recommandeur affiché), Vrai ou Bluff contre Fortuna la croupière IA, Cartes Chrono, 404 « Rien ne va plus » ; WCAG 2.2 AA | [`docs/jury/cgi-casino.md`](docs/jury/cgi-casino.md), [`docs/accessibilite.md`](docs/accessibilite.md) |
| **Toyota** — développer façon TPS | Jidoka (`npm run verify`), poka-yoke ESLint, usine qualité + SonarCloud à chaque push, commits lissés | [`docs/kaizen.md`](docs/kaizen.md) |
| **IA qu'à demander** — serveur MCP | Recherche d'œuvres, cartel, visite guidée avec lien profond, Vrai ou Bluff, Argus, souvenir proposé au livre d'or (jeton + confirmation + modération) | [`docs/mcp/README.md`](docs/mcp/README.md) |
| **Litha** — Coffee Loading | Loader machine à café sur toutes les attentes réelles (GLB 3D en progression réelle, IA en mode indéterminé) et démo `/cafe-litha` | [`packages/litha-coffee-loader/README.md`](packages/litha-coffee-loader/README.md) |
| **CESI** — To IA or not to BE | Argus, le détective (`/argus`) : 5 à 8 réponses, verdict argumenté (humain / IA / indécis) ; réussir donne le statut VIP du casino | [`docs/detective/strategie.md`](docs/detective/strategie.md) |

Le tableau de bord complet pour le jury : [`docs/jury/README.md`](docs/jury/README.md).

## Lancer en local

```bash
npm ci          # Node ≥ 22 (.nvmrc)
npm run dev     # API Hono sur 8787 + site Vite sur 5173 (proxy /api et /mcp)
npm test        # toute la suite Vitest, sans réseau
npm run verify  # lint, types, couverture, duplication, audit, build
```

Sans clé d'IA, la passerelle LLM utilise un fournisseur `mock` déterministe : tout fonctionne hors ligne. Les variables d'environnement (toutes optionnelles) sont décrites dans [`docs/architecture.md`](docs/architecture.md) et listées sans valeur dans `.env.example`.

## Architecture

```mermaid
flowchart LR
    Visitor["Visiteur / jury"] --> Web["apps/web — React 19 + Vite\n2D accessible + 3D three.js"]
    Web --> API["apps/api — Hono\n/api/*"]
    Assistant["Assistant IA (client MCP)"] --> MCP["/mcp — SDK MCP v2\nStreamable HTTP"]
    API --> Core["packages/core\nlogique pure"]
    MCP --> Core
    Core --> Content["packages/content\nJSON validés par zod"]
    Web --> Loader["packages/litha-coffee-loader\n(npm)"]
```

Monorepo npm workspaces, TypeScript strict, ESM ; déploiement Vercel (front statique + une fonction Node pour `/api/*` et `/mcp`). Détails : [`docs/architecture.md`](docs/architecture.md), contrats : [`docs/contrats.md`](docs/contrats.md), scène 3D : [`docs/3d.md`](docs/3d.md).

## Licence et crédits

Code sous licence [MIT](LICENSE). Polices libres embarquées (`@fontsource`, aucune ressource CDN), illustrations SVG génératives, scène 3D modélisée pour le projet. Sources des archives citées sur chaque fiche d'œuvre ; crédits complets sur la page `/credits`.
