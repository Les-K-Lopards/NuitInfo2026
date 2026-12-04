# Casino du Temps — guide pour le jury CGI

> Défi CGI « Casino » · projet Mnémosyne, le Musée des souvenirs du futur (2006→2046) · équipe Les K-Lopards.
> Aucun argent réel : les jetons se gagnent **uniquement en apprenant**, ne s'achètent jamais, et toutes les probabilités sont affichées.

## 1. Lancer le projet

En ligne : **https://mnemosyne-klopards.vercel.app** (casino : https://mnemosyne-klopards.vercel.app/casino).

En local :

```bash
npm ci          # Node 22 (voir .nvmrc)
npm run dev     # API Hono + site Vite
npm test        # tous les tests Vitest
```

Sans clé d'IA, le fournisseur `mock` répond : tout le casino fonctionne hors ligne (les textes d'IA sont alors remplacés par des gabarits).

## 2. Où est la fonctionnalité

| Adresse | Ce qu'on y trouve |
| --- | --- |
| `/casino` (menu « Casino du Temps ») | Hall du casino : solde de jetons, barème public des gains, avatar, sons, lien vers le physionomiste |
| `/casino/roue` | Roue du Destin : tire une visite guidée du musée sur mesure |
| `/casino/vrai-ou-bluff` | Vrai ou Bluff contre Fortuna, la croupière : parier sur la véracité d'un souvenir |
| `/casino/cartes` | Cartes Chrono : boosters de cartes d'œuvres, jackpots de salle |
| n'importe quelle URL inconnue | 404 « Rien ne va plus » |
| partout | Easter eggs (code Konami, « 777 », console du navigateur) |

Code : `apps/web/src/features/casino/` (interface) et `packages/core/src/casino/` (logique pure, testée), `packages/core/src/museum/planner.ts` (visite guidée), `packages/core/src/shared/rng.ts` (hasard reproductible, jamais `Math.random`).

## 3. Les mécaniques de casino, détournées pour apprendre

1. **Jetons gagnés en apprenant** : lire un cartel, réussir un quiz, finir une visite. Une seule récompense par cible, plafond quotidien de 200 jetons. Aucun achat possible.
2. **Roue du Destin** : chaque case est une salle du musée, sa taille est **exactement** la probabilité calculée par le recommandeur. Le bouton « Pourquoi ces chances ? » montre le calcul. La visite tirée tient dans le temps choisi.
3. **Vrai ou Bluff** : un souvenir s'affiche, vrai (archive sourcée 2006–2026) ou bluff. On mise de 1 à 5 jetons ; la mise **est** le niveau de confiance (55 % à 95 %).
4. **Table des cotes « propre »** : gains et pertes (1 : +1/−1 … 5 : +6/−17) forment une règle de score propre, dérivée du score de Brier : la meilleure stratégie est toujours de miser sa vraie confiance. Le panneau « Cotes et calibration » compare confiance annoncée et réussite réelle.
5. **Cartes Chrono** : boosters de 3 cartes à 5 jetons, taux de base commune 60 %, rare 25 %, épique 12 %, légendaire 3 %, recalculés exactement sur les raretés présentes dans la collection et affichés (par carte et « au moins une par booster »), doublons rendus en jetons, salle complète = jackpot (+50 jetons et une œuvre secrète).
6. **Anti-farm** : une carte déjà jouée ou un solde vide donnent une manche d'entraînement sans jetons.

## 4. Comment l'IA intervient

- **Recommandeur maison** (`packages/core/src/casino/recommender.ts`) : profil d'intérêts appris des lectures, affinité par tags + bonus de nouveauté, puis softmax (température 0,35) avec exploration ε = 0,12, comme un bandit manchot. C'est lui qui dimensionne la Roue, et l'explication est affichée.
- **Narration de la visite** : un LLM raconte la visite tirée (`/api/ai/narrate-tour`), avec repli sur un gabarit si l'IA ne répond pas en 15 s. Sortie rendue en texte, jamais en HTML.
- **Carte surprise de Fortuna** : un LLM invente un bluff plausible (`/api/ai/bluff`), validé par zod (année bornée, œuvre liée existante) ; difficulté réglée par la cote Elo du joueur. Pendant l'attente, le loader café Litha (défi Litha) prend le thème du casino.
- **Le message** : la calibration (Brier, Elo) entraîne à doser sa confiance, exactement ce qu'il faut faire face à une IA qui peut « halluciner ».

## 5. Les 21 références casino

| # | Référence | Où la voir |
| --- | --- | --- |
| 1 | Roue du Destin (roulette), cases = probabilités réelles | `/casino/roue` |
| 2 | Jetons gagnés en apprenant, barème public | `/casino` |
| 3 | Mise de 1 à 5 = niveau de confiance | `/casino/vrai-ou-bluff` |
| 4 | Le bluff (Vrai ou Bluff) | `/casino/vrai-ou-bluff` |
| 5 | Fortuna, la croupière | `/casino/vrai-ou-bluff` |
| 6 | Table des cotes publique (règle de score propre) | « Cotes et calibration » |
| 7 | Le sabot : « Carte tirée du sabot de Fortuna » au-dessus de chaque carte | `/casino/vrai-ou-bluff` |
| 8 | Boosters à taux d'apparition affichés | `/casino/cartes` |
| 9 | Jackpot de salle (+50 jetons, œuvre secrète) | `/casino/cartes` |
| 10 | Doublons recyclés en jetons | `/casino/cartes` |
| 11 | 404 « Rien ne va plus » : roulette des codes HTTP (200, 301, 418…) qui tombe toujours sur 404 | toute URL inconnue |
| 12 | Code Konami (↑↑↓↓←→←→BA) → pluie de jetons « JACKPOT » | partout |
| 13 | Taper « 777 » → « Triple sept » | partout |
| 14 | Art ASCII dans la console | F12 |
| 15 | Vocabulaire de croupier : « Faites vos jeux », « Rien ne va plus », « Les jeux sont faits » | Roue et Bluff |
| 16 | Le physionomiste : Argus à l'entrée, statut VIP (+25 jetons) | `/casino` → `/argus` |
| 17 | « Visiter comporte des risques : curiosité, émerveillement, envie de construire l'avenir » | pied de page |
| 18 | Mode aléatoire « Visite à la roulette » (salles à chances égales) | `/casino/roue` |
| 19 | Sons de casino synthétisés (WebAudio), coupés par défaut | bouton « Sons du casino » |
| 20 | Cote Elo (« cote d'esprit critique ») qui adapte la difficulté | `/casino/vrai-ou-bluff` |
| 21 | Loader café Litha au thème casino | « Carte surprise de Fortuna » |

## 6. Accessibilité (deuxième volet du défi CGI)

- Tout se joue au clavier, focus visible, résultats annoncés par `aria-live` (roue, mises, boosters, easter eggs).
- `prefers-reduced-motion` : la roue s'arrête sans animation, la pluie de jetons est remplacée par un message.
- Aucune limite de temps, rien ne clignote, son coupé par défaut.
- La roue est doublée d'un tableau des probabilités lisible par un lecteur d'écran.
- Tests automatiques `vitest-axe` sans violation sur chaque page du casino.

## 7. Qualité

232 tests Vitest sur le casino (cœur + interface), couverture ≈ 98 % des lignes, ESLint (sonarjs, jsx-a11y) sans avertissement, TypeScript strict.

```bash
npx vitest run apps/web/src/features/casino packages/core/src/casino packages/core/src/museum/planner.test.ts
```
