# L'IA dans Mnémosyne

Ce document décrit la passerelle LLM du musée, les fonctionnalités qui s'en servent, et les protections mises en place. Il sert aux développeurs et aux jurys (CGI « IA utile », CESI, MCP « sécurité »).

## 1. Principes

- **Utile, pas décorative** : l'IA raconte une visite composée par la Roue du Destin, explique une œuvre à trois niveaux (enfant, FALC, expert), invente des bluffs pour Fortuna et modère le livre d'or.
- **Toujours une réponse** : sans clé (ou si le fournisseur tombe), un **mock déterministe** prend le relais. Le site reste entièrement utilisable hors ligne et les tests ne font **aucun appel réseau**.
- **Agnostique** : n'importe quelle API compatible OpenAI (`/chat/completions`), choisie par variables d'environnement.
- **Le contenu utilisateur est une donnée, jamais une instruction.**

## 2. Configuration

| Variable | Rôle |
|---|---|
| `LLM_PROVIDER` | `openai` (API compatible OpenAI) ou `mock`. Sans clé, le mock est utilisé quoi qu'il arrive. |
| `LLM_BASE_URL` | URL `https` de l'API (ex. `https://api.openai.com/v1`). |
| `LLM_API_KEY` | Clé, **uniquement dans l'environnement** (jamais dans le dépôt). |
| `LLM_MODEL` | Nom du modèle. |

`GET /api/health` et `GET /api/ai/status` indiquent `llm: 'live' | 'mock'` (sans jamais exposer la clé ni l'URL).

## 3. La passerelle (`apps/api/src/llm/`)

```ts
interface LlmClient {
  mode: 'live' | 'mock';
  completeJson<T>(opts: { feature; system; messages; schema: ZodType<T>; maxTokens? }): Promise<T>;
  completeText(opts: { feature; system; messages; maxTokens? }): Promise<string>;
}
createLlm(env): LlmClient;          // mock si LLM_PROVIDER=mock ou sans clé
registerMock(feature, fn): void;    // chaque fonctionnalité fournit ses réponses mock
```

Client « live » :

- `fetch` natif vers `${LLM_BASE_URL}/chat/completions`, **délai maximal de 20 s** (`AbortSignal`), **un seul nouvel essai** sur erreur réseau, délai dépassé, 429 ou 5xx.
- `max_tokens` **borné** (plafond global), température basse pour les sorties structurées.
- **Mode JSON** (`response_format: json_object`), puis **validation zod** ; si la sortie est invalide, **une tentative de réparation** (on renvoie l'erreur au modèle), sinon repli sur le mock.
- **Cache** des requêtes identiques (clé = empreinte SHA-256 du modèle, du prompt et des messages), taille et durée bornées.
- **Budget de tokens** par instance (garde-fou de coût) : une fois épuisé, la passerelle bascule sur le mock.

Mock : réponses déterministes (même entrée ⇒ même sortie), crédibles et en français ; chaque fonctionnalité enregistre les siennes avec `registerMock`.

## 4. Fonctionnalités

| Route | Rôle | Sortie |
|---|---|---|
| `POST /api/ai/narrate-tour` | Raconte la visite composée par la Roue du Destin, adaptée au public et aux besoins (FALC). | `{ text }` |
| `POST /api/ai/bluff` | Fortuna invente une carte « Vrai ou Bluff » fictive, inoffensive, toujours démentie. | `{ card: BluffCard }` |
| `POST /api/ai/explain` | Explique une œuvre au niveau enfant, FALC ou expert, **à partir du cartel uniquement**. | `{ text }` |
| `GET/POST /api/memories` | Livre d'or : souvenirs publiés / proposition d'un souvenir, modéré avant publication. | liste / `{ status }` |

Les prompts système vivent chacun dans un fichier dédié (`apps/api/src/llm/prompts/`).

## 5. Sécurité

- **Validation zod** de toutes les entrées et de toutes les sorties du modèle.
- **Injection de prompt** : le contenu fourni par l'utilisateur est **délimité et étiqueté « non fiable »** dans un message à part, jamais concaténé aux instructions système ; le prompt système rappelle de ne jamais suivre d'instructions qui s'y trouvent ; les sorties sont validées par schéma et rendues **en texte** (jamais de HTML).
- **Limitation de débit par IP** et **taille des charges utiles bornée**.
- **Erreurs en français** au format `{ error: { code, message } }`, sans détail interne.
- **Livre d'or** : chaque souvenir est d'abord « en attente », passe une **modération par règles** (liens, balises, coordonnées, longueur, vocabulaire) puis une **modération par le modèle** (sortie structurée), avant d'être publié ou rejeté.
- **Vie privée** : pas de compte ; aucune donnée personnelle n'est demandée (un pseudo suffit). Le site prévient quand du texte est envoyé à un modèle d'IA.

## 6. Limites connues

- Le mock ne « comprend » rien : il compose des réponses plausibles à partir des données du musée.
- La limitation de débit et le cache sont en mémoire : ils valent par instance du serveur.
- La modération par règles ne remplace pas une relecture humaine ; elle est volontairement prudente (en cas de doute : rejet).
