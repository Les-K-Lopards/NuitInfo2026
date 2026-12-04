# Guide du jury — Mnémosyne (Nuit de l'Info 2026, Les K-Lopards)

**Site en ligne : <https://mnemosyne-klopards.vercel.app>** · page de démarrage rapide intégrée au site : [`/jury`](https://mnemosyne-klopards.vercel.app/jury) · dépôt : <https://github.com/Les-K-Lopards/NuitInfo2026>

Mnémosyne est un musée en ligne des réussites de l'humanité, de 2006 à 2046 : des faits réels et sourcés jusqu'en 2026, puis une fiction optimiste toujours signalée. Les cinq défis sont des ailes du même musée.

**Se repérer** : le menu a quatre rubriques, **Le musée** (`/salles`), **Visite 3D** (`/visite-3d`), **Activités** (`/activites` : Casino du Temps, Argus, Café Litha) et **Livre d'or** (`/livre-dor`). Accessibilité, crédits et espace jury sont dans le pied de page.

| Défi | Où le voir (en une minute) | Dossier pour le jury |
|---|---|---|
| **Sujet national** — musée des réussites 2006→2046 | `/` (hall), `/salles`, `/oeuvres/:id` (cartel, version FALC, lecture audio), `/frise`, `/visites`, `/expositions/:id`, `/recherche`, `/visite-3d`, `/livre-dor` | [`../architecture.md`](../architecture.md), [`../3d.md`](../3d.md) |
| **CGI** — Casino du Temps et accessibilité | menu « Activités » : `/activites`, puis `/casino`, `/casino/roue`, `/casino/vrai-ou-bluff`, `/casino/cartes` ; toute URL inconnue (404) ; pied de page : `/accessibilite` | [`cgi-casino.md`](cgi-casino.md) (guide, 22 références, mail), [`../accessibilite.md`](../accessibilite.md) |
| **Toyota** — développer façon TPS | dépôt public, runs « TPS Challenge », SonarCloud `Les-K-Lopards_NuitInfo2026` | [`../kaizen.md`](../kaizen.md) |
| **IA qu'à demander** — serveur MCP | `https://mnemosyne-klopards.vercel.app/mcp` (Streamable HTTP) ; les souvenirs proposés arrivent sur `/livre-dor`. Le jeton d'écriture est remis au jury avec le rendu, jamais publié dans le dépôt ; sans jeton, les outils de lecture fonctionnent | [`guide de test jury`](../mcp/jury.md), [`../mcp/README.md`](../mcp/README.md), [`../mcp/demo-video.md`](../mcp/demo-video.md) |
| **Litha** — Coffee Loading (paquet npm) | menu « Activités » : `/cafe-litha` (démo), puis toutes les attentes réelles : chargement 3D (progression réelle), Argus, Fortuna, Roue, livre d'or | [`../../packages/litha-coffee-loader/README.md`](../../packages/litha-coffee-loader/README.md), npm : [`litha-coffee-machine-loader`](https://www.npmjs.com/package/litha-coffee-machine-loader) |
| **CESI** — To IA or not to BE (Argus) | menu « Activités » : `/argus` (aussi depuis le casino : le physionomiste) | [`guide de test jury`](../detective/guide-jury.md), [`../detective/strategie.md`](../detective/strategie.md), procès-verbaux [`humain`](../detective/pv-humain-simule.md) et [`IA`](../detective/pv-ia.md), [`script vidéo`](../detective/script-video.md) |

## Lancer en local

```bash
npm ci        # Node 22 (.nvmrc)
npm run dev   # API Hono (8787) + site Vite (5173)
npm test      # toute la suite Vitest, sans réseau
```

Sans clé d'IA, le fournisseur `mock` répond de façon déterministe : tout fonctionne hors ligne.

## Vidéos

| Défi | Durée | Script |
|---|---|---|
| Litha | ≤ 60 s | [`packages/litha-coffee-loader/docs/video-60s.md`](../../packages/litha-coffee-loader/docs/video-60s.md) |
| Argus (CESI) | ≤ 2 min | [`../detective/script-video.md`](../detective/script-video.md) |
| MCP | ≤ 3 min | [`../mcp/demo-video.md`](../mcp/demo-video.md) |
