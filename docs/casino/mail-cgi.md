# Mail au jury CGI — Casino du Temps

**À :** defiCGI.nuitdelinfo@gmail.com
**Objet :** [Nuit de l'Info 2026] Les K-Lopards — Mnémosyne : le Casino du Temps (défi CGI)

---

Bonjour,

L'équipe **Les K-Lopards** présente le **Casino du Temps**, intégré à **Mnémosyne, le Musée des souvenirs du futur (2006→2046)**. Ici on ne mise pas d'argent : on mise ce qu'on a appris. Les jetons se gagnent uniquement en apprenant, ne s'achètent jamais, et chaque probabilité est affichée.

Le détail complet (fichiers, calculs, accessibilité) est dans `docs/casino/guide-jury-cgi.md`.

## 1. Où est la fonctionnalité et comment l'utiliser

Site : **[URL DU SITE]** · Dépôt : https://github.com/Les-K-Lopards/NuitInfo2026

1. Menu « Casino du Temps » (`/casino`) : le hall affiche votre solde, le barème des gains et l'entrée des trois jeux.
2. Gagnez des jetons en lisant un cartel d'œuvre, en réussissant un quiz ou en terminant une visite (une fois par cible, 200 jetons par jour au plus).
3. **Roue du Destin** (`/casino/roue`) : choisissez votre temps de visite, « Faites vos jeux », la roue tire une salle et compose une visite guidée racontée. « Pourquoi ces chances ? » montre le calcul.
4. **Vrai ou Bluff** (`/casino/vrai-ou-bluff`) : Fortuna, la croupière, montre un souvenir. Vrai ou bluff ? Misez de 1 à 5 jetons selon votre confiance, puis découvrez la réponse et sa source.
5. **Cartes Chrono** (`/casino/cartes`) : ouvrez un booster de 3 cartes d'œuvres (5 jetons) ; complétez une salle pour décrocher le jackpot.
6. Essayez une adresse inconnue (`/nulle-part`), le code Konami ou de taper « 777 ».

## 2. Mécanique casino et valeur apportée

- **Roulette** → visite guidée sur mesure : les cases de la roue ont exactement la taille de la probabilité calculée pour vous. On découvre le musée autrement, sans jamais être enfermé dans ses goûts.
- **Mise** → niveau de confiance : la table des gains est une règle de score « propre » (dérivée du score de Brier). Miser sa vraie confiance est toujours la meilleure stratégie : le jeu entraîne l'esprit critique et la calibration, au lieu de récompenser le coup de poker.
- **Boosters** → collection d'œuvres : taux de base 60 / 25 / 12 / 3 % (commune → légendaire), recalculés exactement sur la collection réelle et affichés en tableau, doublons rendus en jetons.
- **Éthique** : aucun argent réel, rien à acheter, probabilités publiques, plafonds affichés, aucune limite de temps, son coupé par défaut, jouable entièrement au clavier et au lecteur d'écran (WCAG 2.2 AA).

## 3. Comment intervient l'IA

- **Algorithme de recommandation maison** (TypeScript, `packages/core/src/casino/recommender.ts`) : profil d'intérêts appris de vos lectures, affinité par thèmes + bonus de nouveauté, puis softmax (température 0,35) et exploration ε = 0,12, à la manière d'un bandit manchot. Il dimensionne la Roue ; le calcul est montré au joueur.
- **Modèle de langage via notre API** (`/api/ai/narrate-tour`) : raconte la visite tirée. Si l'IA ne répond pas, un texte gabarit prend le relais.
- **Modèle de langage via notre API** (`/api/ai/bluff`) : invente des « cartes surprises » de bluff plausibles, validées par schéma (zod) avant affichage ; leur difficulté suit la cote Elo du joueur.
- Le fournisseur de modèle est configurable côté serveur (voir `docs/ia.md`) ; toutes les sorties d'IA sont affichées en texte brut, jamais interprétées.

## 4. Références casino (21)

1. Roue du Destin (roulette) aux cases proportionnelles aux vraies probabilités
2. Jetons gagnés en apprenant, barème public
3. Mise de 1 à 5 = niveau de confiance
4. Le bluff (Vrai ou Bluff)
5. Fortuna, la croupière
6. Table des cotes publique
7. Le sabot de cartes (« Carte tirée du sabot de Fortuna »)
8. Boosters à taux d'apparition affichés
9. Jackpot de salle (+50 jetons et une œuvre secrète)
10. Doublons recyclés en jetons
11. Page 404 « Rien ne va plus » : une roulette des codes HTTP qui tombe toujours sur 404
12. Code Konami → pluie de jetons « JACKPOT »
13. Taper « 777 » → « Triple sept »
14. Art ASCII dans la console du navigateur (F12)
15. Vocabulaire de croupier : « Faites vos jeux », « Rien ne va plus », « Les jeux sont faits »
16. Le physionomiste : Argus à l'entrée, statut VIP (+25 jetons)
17. « Visiter comporte des risques : curiosité, émerveillement, envie de construire l'avenir » (pied de page)
18. Mode aléatoire « Visite à la roulette »
19. Sons de casino synthétisés, coupés par défaut
20. Cote Elo, la « cote d'esprit critique »
21. Le loader café Litha aux couleurs du casino pendant que l'IA invente une carte

L'emplacement exact de chaque référence est dans `docs/casino/guide-jury-cgi.md` (section 5).

## 5. Lancer le projet

En ligne : **[URL DU SITE]**

En local (Node 22) :

```bash
git clone https://github.com/Les-K-Lopards/NuitInfo2026.git
cd NuitInfo2026
npm ci
npm run dev
```

Sans clé d'IA, le fournisseur `mock` répond et tout le casino reste jouable.

Merci pour ce défi !

L'équipe Les K-Lopards
