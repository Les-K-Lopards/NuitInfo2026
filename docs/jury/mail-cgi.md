# Corps du mail — Défi CGI (Casino & Accessibilité)

**À :** `defiCGI.nuitdelinfo@gmail.com`
**Objet :** [Nuit de l'Info 2026] Les K-Lopards — Mnémosyne (Défi CGI : Casino & Accessibilité)

Bonjour,

Dans le cadre de la Nuit de l'Info 2026, l'équipe **Les K-Lopards** présente **Mnémosyne, le Musée des souvenirs du futur (2006→2046)**, intégrant le défi **CGI — Casino & Accessibilité**.

**Site déployé :** `[URL_DU_SITE_À_COMPLÉTER]`
**Dépôt GitHub :** `https://github.com/Les-K-Lopards/NuitInfo2026`
**Guide détaillé :** `docs/casino/guide-jury-cgi.md` · **Bilan accessibilité :** `docs/accessibilite.md`

## 1. Où est la fonctionnalité et comment l'utiliser
| Route | Fonctionnalité |
| :--- | :--- |
| `/casino` | Hall du casino : solde de jetons, barème public des gains, avatar, sons |
| `/casino/roue` | Roue du Destin : tire une visite guidée sur mesure |
| `/casino/vrai-ou-bluff` | Vrai ou Bluff contre Fortuna : parier sur la véracité d'un souvenir |
| `/casino/cartes` | Cartes Chrono : boosters de cartes d'œuvres et jackpots de salle |
| URL inconnue | 404 « Rien ne va plus » (roulette des codes HTTP) |

## 2. Quelle mécanique casino et quelle valeur
- **Jetons gagnés en apprenant** (lecture de cartels, quiz, visites ; plafond 200/jour, aucun achat, aucun argent réel).
- **Roue du Destin** : taille des cases = probabilité exacte du recommandeur, avec explication affichée.
- **Vrai ou Bluff & Cotes propres** : mise de 1 à 5 = niveau de confiance (55 % à 95 %), barème dérivé du score de Brier pour encourager la calibration honnête.
- **Cartes Chrono** : boosters à taux affichés (60 % / 25 % / 12 % / 3 %), doublons recyclés, jackpot de salle (+50 jetons).
- **Accessibilité WCAG 2.2 AA** : navigation clavier, `aria-live`, `prefers-reduced-motion`, alternative 2D, son coupé par défaut, `vitest-axe` sans violation.

## 3. Comment intervient l'IA (modèle, API, algorithme)
- **Recommandeur maison** (`packages/core/src/casino/recommender.ts`) : affinité par tags + nouveauté, softmax (τ = 0,35) et exploration ε = 0,12.
- **Narration & Bluff** : routes `/api/ai/narrate-tour` et `/api/ai/bluff` (LLM avec validation `zod` et repli sur fournisseur `mock` hors ligne) ; difficulté ajustée par cote Elo.

## 4. Liste des 21 références casino
Le projet intègre **21 références casino** (Roue du Destin, Fortuna, sabot, boosters, jackpot, 404 roulette HTTP, code Konami, « 777 », art ASCII console, vocabulaire de croupier, Argus physionomiste, Elo, loader Litha thématisé, etc.).
→ Liste complète et emplacements dans `docs/casino/guide-jury-cgi.md` (§5).

## 5. Comment lancer le projet
```bash
npm ci          # Node 22 (.nvmrc)
npm run dev     # API Hono + site Vite
npm test        # Tests Vitest
```
*(Fonctionne hors ligne grâce au fournisseur `mock` sans clé d'IA.)*

Cordialement,
L'équipe **Les K-Lopards**
