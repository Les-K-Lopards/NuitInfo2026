# Contrats d’interface — Mnémosyne

Types, routes et points de branchement partagés par le web, l’API, le serveur MCP et la scène 3D. Toute évolution d’un contrat met à jour ce fichier dans le même commit.

## 1. Paquets du monorepo (npm workspaces)

| Dossier | Nom npm | Rôle |
|---|---|---|
| `apps/web` | `@mnemosyne/web` (privé) | Front React 19 + Vite |
| `apps/api` | `@mnemosyne/api` (privé) | Hono : `/api/*` et `/mcp` |
| `packages/core` | `@mnemosyne/core` (privé) | Logique métier pure (sans DOM ni réseau) |
| `packages/content` | `@mnemosyne/content` (privé) | Données JSON + schémas zod + chargeur typé |
| `packages/litha-coffee-loader` | `@k-lopards/litha-coffee-loader` (alias interne ; publié sur npm sous `litha-coffee-machine-loader`, `litha-coffee-loader` étant déjà pris) | Loader café, zéro dépendance |

Imports par sous-chemins (pas de baril global partagé) : `@mnemosyne/core/shared`, `@mnemosyne/core/museum`, `@mnemosyne/core/casino`, `@mnemosyne/core/detective`. Chaque domaine a son `index.ts`.

## 2. Types métier

```ts
// packages/core/src/museum/types.ts
export type Era = 'archive' | 'future';            // archive = 2006–2026 réel et sourcé ; future = 2027–2046 fiction assumée
export type RoomId = 'sante-vivant' | 'climat-energie' | 'espace' | 'numerique-ia' | 'societe-inclusion' | 'cabinet-curiosites';
export interface Source { label: string; url: string }               // https uniquement
export interface Exhibit {
  id: string; title: string; year: number; era: Era; roomId: RoomId;
  summary: string;          // ≤ 280 caractères
  story: string;            // 600–1200 caractères (le cartel long)
  easyRead: string;         // version FALC : phrases courtes, mots simples
  impact: string;           // pourquoi ça compte
  people: string[];         // personnes/collectifs (réels seulement pour l'ère archive)
  tags: string[];
  happyAccident?: boolean;  // « hasard heureux »
  sources: Source[];        // ≥ 1 si era === 'archive'
  image: { alt: string; motif: string };   // motif = clé de l'illustration SVG générative
  quiz?: { question: string; choices: string[]; answerIndex: number; explanation: string };
}
export interface Room { id: RoomId; title: string; subtitle: string; description: string; accent: string; icon: string }
export interface Tour { id: string; title: string; description: string; exhibitIds: string[]; durationMinutes: number; audience: 'tous' | 'enfants' | 'experts' }
export interface Exhibition { id: string; title: string; kind: 'permanent' | 'temporary' | 'curiosity'; description: string; exhibitIds: string[] }
export interface BluffCard { id: string; title: string; year: number; claim: string; debunk: string; relatedExhibitId?: string }
export interface VisitorProfile {
  interests: Record<string, number>;   // tag → poids
  visited: string[]; audience: 'tous' | 'enfants' | 'experts';
  needs: { easyRead: boolean; audio: boolean; reducedMotion: boolean };
}

// packages/core/src/shared/rng.ts — SEULE source d'aléatoire du dépôt (Math.random est interdit)
export interface Rng { next(): number /* [0,1) */; int(min: number, max: number): number; pick<T>(items: readonly T[]): T }
export function createRng(seed?: number): Rng; // sans seed : crypto.getRandomValues ; avec seed : mulberry32 (tests)

// packages/core/src/casino/
export type ChipEvent = { type: 'earn' | 'bet' | 'payout' | 'bonus'; amount: number; reason: string; at: number };
export function applyChipEvent(balance: number, e: ChipEvent): number;          // jamais négatif, plafonds documentés
export interface WheelSegment { roomId: RoomId; probability: number; reason: string }   // Σ probability = 1
export function computeWheel(profile: VisitorProfile, exhibits: readonly Exhibit[] = []): WheelSegment[]; // sans catalogue : repli sur les intérêts indexés par roomId

// packages/core/src/museum/planner.ts — partagé par le web (Roue du Destin) ET le MCP
export function planTour(input: { profile: VisitorProfile; minutes: number; interests?: string[]; exhibits: readonly Exhibit[] }, rng: Rng): Tour; // le cœur est pur : l'appelant (web, MCP) passe les œuvres du chargeur de contenu

// packages/core/src/museum/search.ts et timeline.ts
export function searchExhibits(exhibits: readonly Exhibit[], q: { text?: string; roomId?: RoomId; era?: Era; yearFrom?: number; yearTo?: number }): Exhibit[];
export function buildTimeline(exhibits: readonly Exhibit[]): { year: number; era: Era; exhibitIds: string[] }[];

// packages/core/src/detective/
export interface TypingSignals { msToFirstKey: number; msTotal: number; keystrokes: number; backspaces: number; pastes: number; pastedChars: number; tabSwitches: number; assistiveTech: boolean; pauseCv?: number /* coefficient de variation des pauses entre frappes */ }
export interface Evidence { id: string; weight: number /* log-odds, + = IA */; reason: string; quote?: string }
export interface Verdict { label: 'humain' | 'ia' | 'indecis'; probabilityAi: number; reasons: string[]; limits: string[] }
```

## 3. Contenu (`@mnemosyne/content`)

- Données : `packages/content/data/{rooms,exhibits,tours,exhibitions,bluffs}.json` et `packages/content/data/copy/*.json`.
- Chargeur : `export const rooms: Room[]; exhibits: Exhibit[]; tours: Tour[]; exhibitions: Exhibition[]; bluffs: BluffCard[]; getExhibit(id): Exhibit | undefined; getRoom(id): Room | undefined; getCopy(name): Record<string, string>`. Tout est validé par zod au chargement, et un test fait échouer `npm test` si un JSON viole le schéma.

## 4. API HTTP (`apps/api`) — entrées et sorties validées par zod

```
GET  /api/health                                   → { ok, version, llm: 'live' | 'mock' }
POST /api/ai/narrate-tour {tour, profile}           → { text }
POST /api/ai/bluff        {difficulty}              → { card: BluffCard }
POST /api/ai/explain      {exhibitId, level: 'enfant'|'falc'|'expert'} → { text }
POST /api/detective/turn  {turns:[{question, answer, signals: TypingSignals}]} → { reply, evidence, probabilityAi, done, verdict? }   // sans état côté serveur
GET  /api/memories ; POST /api/memories {title, year, text, pseudo} → { status: 'pending'|'published'|'rejected' }
ALL  /mcp                                           → serveur MCP (Streamable HTTP)
```
Erreurs : `{ error: { code: string, message: string /* français */ } }` avec le bon statut HTTP.

## 5. Points de branchement

Chaque feature expose ses routes, le registre les assemble.

- **Web** : `apps/web/src/features/<feature>/routes.tsx` exporte `export const routes: RouteObject[]` (pages chargées en `lazy`). Le registre `apps/web/src/app/routes.tsx` les concatène. Features : `museum`, `a11y`, `jury`, `casino`, `detective`, `museum3d`, `activities`, `cafe`, `memories`. Le menu (quatre rubriques) et le pied de page sont décrits dans `apps/web/src/app/shell/navigation.ts`.
- **API** : `apps/api/src/routes/<x>/index.ts` exporte `export const <x>Routes: Hono`, monté par `createApp()` sur `/api/<x>` (`ai`, `detective`, `memories`). `apps/api/src/mcp/index.ts` exporte `export function createMcpRoutes(deps: AppDeps): Hono`, monté sur `/mcp`. `AppDeps` (dans `apps/api/src/env.ts`) = `{ env, llm, store }`.
- **Passerelle LLM** : `apps/api/src/llm/index.ts`
  ```ts
  export interface LlmClient {
    mode: 'live' | 'mock';
    completeJson<T>(opts: { feature: string; system: string; messages: { role: 'user' | 'assistant'; content: string }[]; schema: ZodType<T>; maxTokens?: number }): Promise<T>;
    completeText(opts: { feature: string; system: string; messages: { role: 'user' | 'assistant'; content: string }[]; maxTokens?: number }): Promise<string>;
  }
  export function createLlm(env: Env): LlmClient; // mock si LLM_PROVIDER=mock ou sans clé
  ```
  Le mock reçoit un `feature` et renvoie une réponse déterministe crédible ; chaque feature peut enregistrer ses réponses mock (`registerMock(feature, fn)`).
- **Store des souvenirs** : `apps/api/src/store/index.ts` → `interface MemoryStore { list(): Promise<Memory[]>; propose(input, meta?): Promise<{ id: string; status }>; setStatus(id, status, reason?): Promise<void> }` ; `createStore(env)` choisit Upstash si les variables existent, sinon la mémoire. Pipeline complet (modération règles + IA) : `submitMemory(deps, input, source)`, à utiliser par le MCP.
- **Store casino** : `apps/web/src/features/casino/store.ts` → `useCasinoStore` (zustand persistant) avec `{ balance, events, vip, tourIds }` et actions `earn(amount, reason)`, `bet(amount, reason)`, `payout(amount, reason)`, `grantVip()`, `setTour(ids)`. Le musée appelle `earn` (œuvre lue, quiz réussi), Argus appelle `grantVip()` + `earn`, la 3D lit `tourIds`.
- **Store accessibilité** : `apps/web/src/features/a11y/store.ts` → `useA11yStore` avec `{ textScale, highContrast, easyReading, reducedMotion, easyReadByDefault, audio }`. `reducedMotion` vaut la préférence système par défaut.
- **Loader Litha** : `import { CoffeeLoader, trackFetchProgress } from '@k-lopards/litha-coffee-loader'` (dépendance de workspace de `apps/web`). Helper React dans `apps/web/src/features/cafe/useCoffeeLoader.ts` : `useCoffeeLoader(options) → { open, setProgress, complete, close }`.
- **Cartel d'œuvre** (réutilisé par la 3D) : `apps/web/src/features/museum/ExhibitCard.tsx` → `<ExhibitCard exhibit={…} headingLevel={2|3} />`.

## 6. Liens profonds (utilisés par le MCP et la Roue)

`/oeuvres/:id` · `/visite?ids=a,b,c&titre=…` · `/casino/vrai-ou-bluff` · `/argus` · `/livre-dor`

## 7. Routes web pré-enregistrées

`/` (hall), `/salles`, `/salles/:roomId`, `/oeuvres/:exhibitId`, `/frise`, `/visites`, `/visite`, `/expositions/:id`, `/recherche`, `/visite-3d`, `/activites`, `/casino`, `/casino/roue`, `/casino/vrai-ou-bluff`, `/casino/cartes`, `/argus`, `/cafe-litha`, `/livre-dor`, `/accessibilite`, `/profil`, `/credits`, `/jury`, `*` (404).

## 8. Variables d'environnement (jamais dans le dépôt ; `.env.example` sans valeurs)

`LLM_PROVIDER` (`openai`|`mock`), `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`, `MCP_WRITE_TOKENS` (liste séparée par des virgules), `PUBLIC_SITE_URL`, `ALLOWED_HOSTS`, `ALLOWED_ORIGINS`, optionnel `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`.

## 9. Scène 3D (`apps/web/public/museum/musee.glb`, produite sous Blender)

- Un objet vide `exhibit:<id>` par œuvre du catalogue, avec la propriété glTF `extras.exhibitId` (lue dans three.js par `object.userData.exhibitId`).
- Un repère `spawn` à hauteur d’yeux, regard vers −Z.
- Compression `meshopt` (décodeur bundlé `three/examples/jsm/libs/meshopt_decoder.module.js`), poids ≤ 5 Mo, aucune texture externe.
- Les identifiants doivent correspondre exactement à `packages/content/data/exhibits.json` (test `sceneAsset.test.ts`). Détails : `docs/3d.md`.
