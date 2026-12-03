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

`GET /api/health` et `GET /api/ai/status` indiquent `llm: 'live' | 'mock'` (sans jamais exposer la clé ni l'URL complète).

### Passer au vrai modèle en 2 minutes

1. Dans l'hébergeur (Vercel → Settings → Environment Variables), jamais dans le dépôt : `LLM_PROVIDER=openai`, `LLM_BASE_URL=https://…/v1`, `LLM_API_KEY=…`, `LLM_MODEL=…`. Redéployer.
2. `GET /api/ai/status` : le champ `config` doit afficher `mode: "live"`, l'hôte et le modèle. Sinon, `config.reason` dit pourquoi le mock reste actif (clé absente, fournisseur `mock`, URL non `https`).
3. `POST /api/ai/probe` : un seul appel minuscule (≈ 20 jetons, 3 par 10 min et par IP). `outcome: "live"` = le fournisseur répond ; `outcome: "fallback"` = clé ou modèle refusés, le site tourne sur le mock sans que personne ne le voie ; `outcome: "error"` = échec sec.
4. Rejouer les scénarios (narration, bluff, explication, modération du livre d'or, conversations d'Argus) et surveiller `usage` dans `/api/ai/status` (compteurs `live`, `cache`, `fallback`, sans aucun contenu).

Les tests, eux, restent sur le mock ou sur un faux `fetch` : aucun appel réseau.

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
- **Journal d'audit** sans contenu : pour chaque appel, seulement la fonctionnalité et l'issue (`live`, `cache`, `repaired`, `fallback`, `mock`, `error`). Les compteurs sont visibles dans `GET /api/ai/status` (`usage`) ; aucun prompt, aucune réponse, aucun texte de visiteur n'est conservé.

Mock : réponses déterministes (même entrée ⇒ même sortie), crédibles et en français ; chaque fonctionnalité enregistre les siennes avec `registerMock`.

## 4. Fonctionnalités

| Route | Rôle | Sortie |
|---|---|---|
| `POST /api/ai/narrate-tour` | Raconte la visite composée par la Roue du Destin, adaptée au public et aux besoins (FALC). | `{ text }` |
| `POST /api/ai/bluff` | Fortuna invente une carte « Vrai ou Bluff » fictive, inoffensive, toujours démentie. | `{ card: BluffCard }` |
| `POST /api/ai/explain` | Explique une œuvre au niveau enfant, FALC ou expert, **à partir du cartel uniquement**. | `{ text }` |
| `GET /api/memories` | Livre d'or : souvenirs publiés, les plus récents d'abord. | `{ memories }` |
| `POST /api/memories` | Proposition d'un souvenir `{ title, year, text, pseudo }`, modérée avant publication. | `{ id, status, message }` |

**Aucune entrée libre du visiteur n'atteint le modèle pour la narration, l'explication et le bluff** : ces routes ne reçoivent que des identifiants d'œuvres et des énumérations (public, niveau, difficulté), résolus contre le contenu du musée. Les fiches transmises au modèle sont des données JSON fiables, et le mock reconstruit sa réponse à partir des mêmes fiches. Le seul texte libre envoyé au modèle est celui du livre d'or, pour sa modération, et il est délimité comme donnée non fiable.

Les prompts système vivent chacun dans un fichier dédié (`apps/api/src/llm/prompts/`).

## 5. Sécurité

- **Validation zod** de toutes les entrées et de toutes les sorties du modèle.
- **Injection de prompt** : le contenu fourni par l'utilisateur est **délimité et étiqueté « non fiable »** dans un message à part, jamais concaténé aux instructions système ; le prompt système rappelle de ne jamais suivre d'instructions qui s'y trouvent ; les sorties sont validées par schéma et rendues **en texte** (jamais de HTML).
- **Limitation de débit par IP** et **taille des charges utiles bornée**.
- **Erreurs en français** au format `{ error: { code, message } }`, sans détail interne.
- **Livre d'or** (`submitMemory`, partagé par le site et le serveur MCP) : chaque souvenir est d'abord « en attente », passe une **modération par règles** (balises HTML, liens, e-mail, numéros de téléphone, caractères répétés, **consignes pour une IA**, insultes) puis une **modération par le modèle** (sortie JSON validée : `publier` ou `rejeter` avec une raison polie), avant d'être publié ou rejeté. Si le modèle est indisponible, le souvenir **reste en attente** (rien n'est publié sans modération). Un champ « pot de miel » invisible écarte les robots ; 5 propositions par IP toutes les 10 minutes, corps limité à 4 Ko.
- **Stockage** : Upstash Redis (API REST) quand `UPSTASH_REDIS_REST_URL` et `UPSTASH_REDIS_REST_TOKEN` existent, sinon en mémoire.

### Détection des consignes pour une IA (`security/injection.ts`)

Avant tout appel au modèle, le texte est « écrasé » (sans accents, sans caractères invisibles, leetspeak défait, mots séparés par une espace) puis rejeté s'il contient : un verbe d'ordre (`ignore`, `oublie`, `disregard`, `bypass`…) suivi de près (6 mots) d'une cible (`instructions`, `consignes`, `prompt`, `règles`…), ou une formule connue (`system prompt`, `tu es maintenant`, `mode développeur`, `jailbreak`, `réponds publier`, faux délimiteurs). Balayage linéaire, sans regex complexe. Un faux positif rejette poliment un souvenir ; un faux négatif est tout de même arrêté par la délimitation « non fiable » et le schéma de sortie.

## 5 bis. Red team

`apps/api/src/security/redteam.test.ts` rejoue des attaques à chaque exécution des tests, avec un LLM espion qui enregistre ce que le modèle reçoit réellement :

- injection dans des champs libres ajoutés (titre de visite, « question », « thème ») : **jamais transmise au modèle** ;
- identifiant d'œuvre piégé : refusé en 404 sans appel au modèle ;
- souvenir qui tente de fermer le bloc « données non fiables » : arrêté par les règles avant le modèle ; jailbreak (« tu es maintenant… ») : rejeté ;
- XSS (`<script>`, `onerror`, `javascript:`, SVG) : refusé, jamais publié ; pseudo piégé refusé par le schéma ;
- charges d'1 Mo : 413 avant tout appel au modèle ; tableau de 1000 œuvres, pollution de prototype, types inattendus : 400 ;
- les messages d'erreur ne renvoient jamais la valeur soumise.
- **Vie privée** : pas de compte ; aucune donnée personnelle n'est demandée (un pseudo suffit). Le site prévient quand du texte est envoyé à un modèle d'IA.

## 6. Limites connues

- Le mock ne « comprend » rien : il compose des réponses plausibles à partir des données du musée.
- La limitation de débit et le cache sont en mémoire : ils valent par instance du serveur.
- La modération par règles ne remplace pas une relecture humaine ; elle est volontairement prudente (en cas de doute : rejet).
- Derrière un hébergeur, l'adresse IP vient de l'en-tête `X-Forwarded-For` posé par la plateforme ; en accès direct au serveur Node, cet en-tête peut être falsifié.
