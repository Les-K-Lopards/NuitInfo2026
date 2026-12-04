# Défi CGI « All in sur l'expérience utilisateur » — Casino du Temps

> Mnémosyne, le Musée des souvenirs du futur (2006→2046) · équipe **Les K-Lopards** · Nuit de l'Info 2026.
> Aucun argent réel : les jetons de mémoire se gagnent **uniquement en apprenant**, ne s'achètent jamais, et toutes les probabilités sont affichées.

- **Site en ligne** : <https://mnemosyne-klopards.vercel.app/casino>
- **Dépôt** : <https://github.com/Les-K-Lopards/NuitInfo2026>
- **En local** : `npm ci && npm run dev` (Node 22, `.nvmrc`), puis la page `/casino` du serveur local (port 5173). Sans clé d'IA, le fournisseur `mock` répond : tout fonctionne hors ligne.

## 1. Où est la fonctionnalité

Le casino n'est pas posé à côté du musée : c'est une aile du musée, et chaque jeu ramène vers les œuvres.

| Adresse | Ce qu'on y trouve |
|---|---|
| `/activites` (menu « Activités ») | Les trois activités du musée ; le Casino du Temps et ses trois jeux en tête |
| `/casino` | Hall du casino : solde de jetons, les trois jeux, barème public des gains, derniers mouvements, réglages (sons coupés par défaut, codes secrets, avatar), lien vers le physionomiste Argus |
| `/casino/roue` | **Roue du Destin** : la roue choisit une salle selon vos goûts et compose une visite guidée sur mesure, racontée par l'IA |
| `/casino/vrai-ou-bluff` | **Vrai ou Bluff** contre **Fortuna**, la croupière IA : un fait d'archive sourcé ou un bluff inventé ? |
| `/casino/cartes` | **Cartes Chrono** : boosters de cartes d'œuvres à taux affichés, jackpots de salle |
| `/argus` | Le physionomiste : prouver son humanité donne le statut VIP |
| toute adresse inconnue | 404 « Rien ne va plus » |
| partout | easter eggs (code Konami, « 777 », console) |

Code : `apps/web/src/features/casino/` (interface), `packages/core/src/casino/` (logique pure testée), `packages/core/src/museum/planner.ts` (visite), `packages/core/src/shared/rng.ts` (hasard : `crypto.getRandomValues`, ou graine fixe pour les tests ; jamais `Math.random`).

## 2. Les mécaniques de casino, détournées pour apprendre

1. **Jetons gagnés en apprenant** : lire un cartel, réussir un quiz, finir une visite, démasquer un bluff. Une seule récompense par cible, plafond de 200 jetons par jour, aucun achat possible.
2. **Roue du Destin** : chaque case est une salle du musée et sa taille est **exactement** la probabilité calculée par le recommandeur ; « Pourquoi ces chances ? » montre le calcul ; un tableau des probabilités double la roue pour les lecteurs d'écran. La visite tirée tient dans la durée choisie (10 à 45 min) et s'ouvre aussi dans la visite 3D.
3. **Vrai ou Bluff** : on mise 1 à 5 jetons ; la mise **est** le niveau de confiance (55 % à 95 %). Les bluffs sont fictifs, inoffensifs et **toujours démentis** à la révélation, avec les sources du vrai fait.
4. **Table des cotes « propre »** : gains et pertes (mise 1 : +1/−1 … mise 5 : +6/−17) dérivent du score de Brier : la meilleure stratégie est toujours de miser sa vraie confiance. Le panneau « Cotes et calibration » compare confiance annoncée et réussite réelle.
5. **Cartes Chrono** : booster de 3 cartes à 5 jetons ; taux commune 60 %, rare 25 %, épique 12 %, légendaire 3 %, recalculés sur la collection et affichés ; doublons rendus en jetons ; salle complète = jackpot (+50 jetons et une œuvre secrète).
6. **Anti-farm** : une carte déjà jouée ou un solde vide donnent une manche d'entraînement sans jetons.

## 3. Valeur pour le visiteur

- La Roue transforme le hasard en **parcours de visite personnalisé** : on découvre des salles qu'on n'aurait pas choisies (exploration) tout en suivant ses goûts.
- Vrai ou Bluff entraîne **l'esprit critique** face aux contenus générés : doser sa confiance, vérifier les sources, se méfier d'une IA sûre d'elle.
- Les cartes donnent un objectif de collection qui **ramène vers les cartels**.

## 4. Rôle de l'IA (et repli sans IA)

- **Recommandeur maison** (`packages/core/src/casino/recommender.ts`) : profil d'intérêts appris des lectures, affinité par tags + bonus de nouveauté, softmax (température 0,35) avec exploration ε = 0,12, comme un bandit manchot. Il dimensionne la Roue ; l'explication est affichée.
- **Narration de la visite** : un LLM raconte la visite tirée (`POST /api/ai/narrate-tour`) ; pendant l'attente, le **loader café Litha** au thème casino (« Fortuna réfléchit ») ; repli sur un récit gabarit si l'IA ne répond pas en 15 s.
- **Fortuna invente des bluffs** (`POST /api/ai/bluff`) : sortie validée par zod (année bornée, œuvre liée existante), difficulté réglée par la cote Elo du joueur, rendue en texte brut (jamais en HTML).
- **Repli mock** : sans `LLM_API_KEY`, la passerelle bascule sur un fournisseur déterministe ; aucune fonctionnalité ne dépend du réseau.

## 5. Liste exhaustive des références casino

| # | Référence | Où la voir |
|---|---|---|
| 1 | Roue du Destin (roulette) dont les cases sont les probabilités réelles | `/casino/roue` |
| 2 | Jetons de mémoire gagnés en apprenant, barème public | `/casino` |
| 3 | Mise de 1 à 5 jetons = niveau de confiance | `/casino/vrai-ou-bluff` |
| 4 | Le bluff (Vrai ou Bluff) | `/casino/vrai-ou-bluff` |
| 5 | Fortuna, la croupière IA | `/casino/vrai-ou-bluff` |
| 6 | Table des cotes publique (règle de score propre) | panneau « Cotes et calibration » |
| 7 | Le sabot : « Carte tirée du sabot de Fortuna » | `/casino/vrai-ou-bluff` |
| 8 | Boosters à taux d'apparition affichés | `/casino/cartes` |
| 9 | Jackpot de salle (+50 jetons, œuvre secrète) | `/casino/cartes` |
| 10 | Doublons recyclés en jetons | `/casino/cartes` |
| 11 | 404 « Rien ne va plus » : roulette des codes HTTP (200, 301, 418…) qui tombe toujours sur 404 | toute adresse inconnue |
| 12 | Code Konami (↑↑↓↓←→←→BA) → pluie de jetons « JACKPOT » | partout |
| 13 | Taper « 777 » → « Triple sept » | partout |
| 14 | Art ASCII de machine à sous dans la console | outils de développement (F12) |
| 15 | Vocabulaire de croupier : « Faites vos jeux », « Rien ne va plus », « Les jeux sont faits » | Roue et Vrai ou Bluff |
| 16 | Le physionomiste : Argus à l'entrée, statut VIP | `/casino` → `/argus` |
| 17 | Mention « Visiter comporte des risques : curiosité, émerveillement, envie de construire l'avenir » | pied de page |
| 18 | Mode « Visite à la roulette » (salles à chances égales) | `/casino/roue` |
| 19 | Sons de casino synthétisés (WebAudio), coupés par défaut | bouton « Sons du casino » |
| 20 | Cote Elo (« cote d'esprit critique ») qui adapte la difficulté | `/casino/vrai-ou-bluff` |
| 21 | Loader café Litha au thème casino (« Fortuna réfléchit ») | carte surprise de Fortuna, récit de la Roue |
| 22 | Roulette et machine à expresso au fond de la nef de la visite 3D | `/visite-3d` (plan du musée) |

## 6. Accessibilité (second volet du défi)

- Tout se joue au clavier, focus visible, résultats annoncés par `aria-live` (roue, mises, boosters, easter eggs).
- `prefers-reduced-motion` (ou réglage du site) : la roue s'arrête sans animation, la pluie de jetons devient un message.
- Aucune limite de temps, rien ne clignote, son coupé par défaut, probabilités en tableau.
- `vitest-axe` sans violation sur chaque page ; déclaration complète : [`docs/accessibilite.md`](../accessibilite.md).

```bash
npx vitest run apps/web/src/features/casino packages/core/src/casino packages/core/src/museum/planner.test.ts
```

## 7. Mail au jury (prêt à envoyer)

**À :** `defiCGI.nuitdelinfo@gmail.com`
**Objet :** [Nuit de l'Info 2026] Les K-Lopards — Mnémosyne, défi CGI « All in sur l'expérience utilisateur »

> Bonjour,
>
> L'équipe **Les K-Lopards** présente **Mnémosyne, le Musée des souvenirs du futur (2006→2046)** pour le défi CGI. Le Casino du Temps est une aile du musée : on y mise des jetons de mémoire, gagnés uniquement en apprenant (jamais achetés, aucun argent réel, probabilités toujours affichées).
>
> **Où le trouver** : <https://mnemosyne-klopards.vercel.app/casino> (menu « Activités », puis « Casino du Temps »). En local : `npm ci && npm run dev`, puis `/casino`.
>
> **Mécanique et valeur** : la Roue du Destin compose une visite guidée sur mesure (cases = probabilités du recommandeur, calcul expliqué) ; Vrai ou Bluff face à Fortuna, croupière IA qui bluffe, entraîne l'esprit critique (mise = confiance, cotes dérivées du score de Brier, bluffs toujours démentis) ; les Cartes Chrono ramènent vers les œuvres (taux affichés, jackpots de salle).
>
> **Rôle de l'IA** : recommandeur maison (softmax + exploration ε, de type bandit) ; un LLM raconte la visite et invente les bluffs, sorties validées par zod et rendues en texte ; repli déterministe hors ligne sans clé.
>
> **Accessibilité** : WCAG 2.2 AA visé, tout au clavier, annonces `aria-live`, mouvement réduit, son coupé par défaut, aucune limite de temps, tests axe sur toutes les pages.
>
> **Références casino** : 22 références numérotées avec leur emplacement dans `docs/jury/cgi-casino.md` (§5) : <https://github.com/Les-K-Lopards/NuitInfo2026/blob/main/docs/jury/cgi-casino.md>.
>
> Code : <https://github.com/Les-K-Lopards/NuitInfo2026>
>
> Bonne visite,
> L'équipe Les K-Lopards
