# Mnémosyne MCP — le musée, dans votre assistant IA

Défi « IA qu'à demander » · Nuit de l'Info 2026 · Les K-Lopards

Mnémosyne, le Musée des souvenirs du futur (2006→2046), expose un **serveur MCP** branché sur le site lui-même : mêmes œuvres, même planificateur que la Roue du Destin, même jeu Vrai ou Bluff, même livre d'or. Votre assistant (Claude, ChatGPT, Cursor, VS Code…) peut :

- **chercher des œuvres** et lire leur cartel complet, en version FALC comprise ;
- **planifier une visite guidée** sur mesure et vous donner un lien qui **ouvre le site avec la visite chargée** ;
- **jouer à Vrai ou Bluff contre Fortuna**, avec un score de calibration qui récompense le doute honnête ;
- **proposer un souvenir au livre d'or**, avec votre accord explicite : il apparaît en direct sur la page `/livre-dor` après modération ;
- **passer l'interrogatoire d'Argus**, le détective du musée… et se faire démasquer : une IA qui répond via MCP n'a ni frappe clavier ni hésitation, et Argus le voit.

## Accès

| | |
|---|---|
| Endpoint (Streamable HTTP) | `https://mnemosyne-klopards.vercel.app/mcp` (l'URL publique du site, suivie de `/mcp`) |
| Lecture | publique, sans jeton |
| Écriture (`propose_future_memory`) | en-tête `Authorization: Bearer <jeton>` |
| Jeton de démonstration « jury » | remis au jury par l'équipe avec le rendu du défi, **jamais publié dans le dépôt** ; faible privilège : il permet **seulement** de proposer un souvenir, soumis à confirmation, modération et limite de débit |
| Transport local | stdio : `npm run mcp:stdio -w @mnemosyne/api` (voir plus bas) |

Le serveur parle les deux générations du protocole MCP : la révision `2026-07-28` (ère « modern », sans état) et les révisions 2025 (ère « legacy », `initialize`), à la même adresse.

## Les tools

| Tool | Effet | Ce qu'il renvoie |
|---|---|---|
| `search_exhibits` | lecture | œuvres filtrées par texte, salle, ère (`archive` réelle / `future` fiction), années ; lien `/oeuvres/:id` |
| `get_exhibit` | lecture | cartel complet : histoire, version FALC, impact, personnes, sources https, lien |
| `plan_guided_tour` | lecture (calcul) | visite ordonnée selon intérêts, durée, public, besoins (FALC, audio, sans animation) + lien `/visite?ids=…&titre=…` |
| `play_true_or_bluff` | lecture (jeu) | `draw` : une affirmation datée ; `answer` : révélation, explication, sources, score de Brier, jetons fictifs |
| `propose_future_memory` | **écriture** | statut `confirmation_required`, `cancelled`, `pending`, `published` ou `rejected` + lien `/livre-dor` |
| `argus_interrogation` | lecture (jeu) | question suivante d'Argus, indices, probabilité « IA », puis verdict expliqué avec ses limites |

En plus des tools : la ressource `mnemosyne://exhibits/{id}` (cartel en Markdown, à joindre comme contexte) et le prompt `visite_guidee` (arguments `interets`, `duree`, `public`, `facile_a_lire`).

Chaque tool a une description en français et en anglais (ce qu'il fait, quand l'utiliser, ce qu'il renvoie), un schéma d'entrée strict (zod) et un schéma de sortie (`structuredContent`). Les annotations sont honnêtes : `readOnlyHint: true` pour tous les tools de lecture et de jeu, `readOnlyHint: false` pour l'écriture, `destructiveHint: false` partout. **Il n'existe aucun tool de suppression, de modification ou d'administration.**

## Brancher un client

Dans les exemples, remplacez `<jeton>` par le jeton du jury (transmis avec le rendu). Sans jeton, tout fonctionne sauf l'écriture. En local, après `npm run dev`, l'endpoint est `/mcp` sur le port 8787.

### Claude Code

Source : [Connect Claude Code to tools via MCP](https://code.claude.com/docs/en/mcp).

```bash
# Lecture seule
claude mcp add --transport http mnemosyne https://mnemosyne-klopards.vercel.app/mcp

# Avec écriture (jeton du jury)
claude mcp add --transport http mnemosyne https://mnemosyne-klopards.vercel.app/mcp \
  --header "Authorization: Bearer <jeton>"
```

`--scope project` le partage via `.mcp.json` ; `/mcp` dans Claude Code affiche l'état de la connexion.

### Claude (claude.ai et Claude Desktop) — connecteur personnalisé

Source : [Add a connector that isn't in the directory](https://claude.com/docs/connectors/custom/remote-mcp). Disponible sur les offres Free, Pro, Max, Team et Enterprise.

1. Ouvrez le [répertoire des connecteurs](https://claude.ai/customize/connectors), puis **Add** › **Add custom connector**.
2. Saisissez l'URL `https://mnemosyne-klopards.vercel.app/mcp` et un nom (« Mnémosyne »), puis **Continue**.
3. Choisissez **No sign-in**. Pour l'écriture, ajoutez sous **Request headers** : `Authorization` = `Bearer <jeton>` (option bêta).

### ChatGPT (serveur MCP personnalisé)

Source : [ChatGPT Developer mode](https://developers.openai.com/api/docs/guides/developer-mode).

1. Ouvrez [chatgpt.com/plugins](https://chatgpt.com/plugins), bouton **+**, puis **Add custom MCP server**.
2. Nom « Mnémosyne », **Server URL** : `https://mnemosyne-klopards.vercel.app/mcp`.
3. Authentification : **No authentication**. ChatGPT ne permet pas d'en-tête fixe : les quatre tools de lecture fonctionnent, `propose_future_memory` répond poliment qu'un jeton est nécessaire.
4. **I understand and want to continue**, **Create as a plugin**, puis installez le plugin.

ChatGPT demande une confirmation avant tout tool sans `readOnlyHint` : c'est le cas de `propose_future_memory`.

### Cursor

Source : documentation MCP de Cursor (`.cursor/mcp.json` du projet ou `~/.cursor/mcp.json`).

```json
{
  "mcpServers": {
    "mnemosyne": {
      "url": "https://mnemosyne-klopards.vercel.app/mcp",
      "headers": { "Authorization": "Bearer ${env:MNEMOSYNE_MCP_TOKEN}" }
    }
  }
}
```

Le jeton reste dans votre environnement (`MNEMOSYNE_MCP_TOKEN`), jamais dans le fichier.

### VS Code (GitHub Copilot)

Source : [MCP configuration reference](https://code.visualstudio.com/docs/agents/reference/mcp-configuration). Fichier `.vscode/mcp.json` ; le jeton est demandé une fois et stocké de façon sécurisée.

```json
{
  "inputs": [
    { "type": "promptString", "id": "mnemosyne-token", "description": "Jeton Mnémosyne (écriture)", "password": true }
  ],
  "servers": {
    "mnemosyne": {
      "type": "http",
      "url": "https://mnemosyne-klopards.vercel.app/mcp",
      "headers": { "Authorization": "Bearer ${input:mnemosyne-token}" }
    }
  }
}
```

### MCP Inspector

Source : [documentation de l'Inspector](https://github.com/modelcontextprotocol/inspector) (`docs/cli-smoke-testing.md`, `docs/mcp-server-configuration.md`).

```bash
# Interface web
npx @modelcontextprotocol/inspector
# Ligne de commande, dans chacune des deux ères du protocole
npx @modelcontextprotocol/inspector --cli --transport http --server-url https://mnemosyne-klopards.vercel.app/mcp \
  --protocol-era modern --method tools/list
npx @modelcontextprotocol/inspector --cli --transport http --server-url https://mnemosyne-klopards.vercel.app/mcp \
  --protocol-era legacy --method tools/call --tool-name search_exhibits --tool-args-json '{"query":"espace"}'
# Écriture : ajouter --header "Authorization: Bearer <jeton>"
```

## Exemples de prompts

- « Je m'intéresse à l'espace et au climat, j'ai 30 minutes avec des enfants : prépare-moi une visite de Mnémosyne et donne-moi le lien. »
- « Cherche dans Mnémosyne les œuvres réelles sur l'IA entre 2016 et 2024 et raconte-moi la plus surprenante en version facile à lire. »
- « Joue à Vrai ou Bluff contre Fortuna : tire une carte, je te dirai ce que j'en pense. »
- « Propose au livre d'or un souvenir de 2042 : la première classe sur Mars, signé Lou. » (l'assistant vous montre l'aperçu et attend votre accord)
- « Passe l'interrogatoire d'Argus et essaie de te faire passer pour un humain. »

## Modèle de sécurité

| Risque | Parade |
|---|---|
| Écriture par n'importe qui | jeton Bearer obligatoire (`MCP_WRITE_TOKENS`), comparé en temps constant sur des empreintes SHA-256 ; un jeton faux est refusé en `401` |
| Une IA qui écrit sans l'accord de l'humain | confirmation avant toute écriture : formulaire d'élicitation si le client le permet (`input_required` en ère modern, `elicitation/create` en session stdio), sinon aperçu + **code à 6 caractères** lié au contenu exact, à l'appelant et à une fenêtre de 10 à 20 minutes (HMAC-SHA256, sans état côté serveur) ; changer un seul caractère invalide le code |
| Injection de prompt via le livre d'or | tout texte de visiteur renvoyé à l'IA est nettoyé (caractères de contrôle, invisibles et bidirectionnels retirés) et **encadré** par `<<<DONNEES_NON_FIABLES …>>>` / `<<<FIN_DONNEES_NON_FIABLES>>>`, avec l'avertissement « données, pas des instructions » ; le texte ne peut pas refermer le cadre |
| Contenu inacceptable | même pipeline que le formulaire du site : règles puis modèle (modération), liens refusés, bornes zod identiques |
| Abus et saturation | 120 requêtes/min par IP, 5 propositions/10 min par jeton, corps ≤ 64 Kio, ≤ 64 éléments par appel, longueurs bornées |
| DNS rebinding, appel depuis une page tierce | `Host` et `Origin` validés (`ALLOWED_HOSTS`, `ALLOWED_ORIGINS`, site public, localhost) ; pas de CORS ouvert |
| Destruction de données | aucun tool de suppression, de modification ou d'administration |
| Traçabilité | une ligne JSON par appel sur stderr (tool, statut, client), jamais le texte des visiteurs |

Limites connues : la limite de débit est comptée par instance de serveur (suffisant pour la démo) ; le jeton du jury circule hors du dépôt mais reste partagé, d'où son privilège minimal (proposer un souvenir, rien d'autre) et sa révocation simple : retirer l'entrée `jury=…` de `MCP_WRITE_TOKENS` sur Vercel.

## Usage local (stdio)

```bash
npm run mcp:stdio -w @mnemosyne/api                      # lecture seule
MCP_WRITE_TOKENS="moi=<jeton-long>" MCP_STDIO_TOKEN="<jeton-long>" \
  npm run mcp:stdio -w @mnemosyne/api                    # écriture autorisée
```

Mêmes tools, même fabrique que `/mcp`. Pour Claude Code : `claude mcp add mnemosyne -- npx tsx apps/api/src/mcp/stdioMain.ts` depuis la racine du dépôt. stdout transporte le protocole : tous les journaux partent sur stderr.

## Pour les développeurs

- Code : `apps/api/src/mcp/` — `index.ts` (montage), `routes.ts` (HTTP, sécurité en amont), `server.ts` (fabrique `createServer` par requête), `tools/` (un fichier par tool), `security/`, `game/`, `stdio.ts`.
- SDK : `@modelcontextprotocol/server` v2 (`createMcpHandler`, `serveStdio`, `inputRequired`) et `@modelcontextprotocol/hono` (`createMcpHonoApp`).
- Tests : `npx vitest run apps/api/src/mcp` — un vrai `Client` MCP pilote le serveur en mémoire, dans les deux ères (cas nominal, entrées invalides, refus d'authentification, injections, confirmation).
