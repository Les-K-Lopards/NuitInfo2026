# Refonte de l'interface de Mnémosyne — design

Date : 4 décembre 2026, 03:00. Gel des fonctionnalités : 06:00.

## Pourquoi

Le porteur du projet trouve le site confus (« on ne comprend rien ») et la visite 3D frustrante : on ne peut pas tourner la tête, seulement glisser sur les côtés. Il demande un site entièrement refait, organisé de façon très claire et visuellement différent. Option retenue : **le musée d'abord**.

## Objectifs

- Comprendre en 5 secondes ce qu'est le site et par où commencer.
- Une visite 3D à la première personne : avancer, reculer, **tourner à gauche et à droite**, regarder autour de soi à la souris ou au doigt.
- Un menu court (4 entrées) et un vocabulaire simple : on nomme les choses par ce qu'elles sont.

## Non-objectifs

- Pas de réécriture du moteur : contenu (`packages/content`), logique (`packages/core`), API, MCP, Argus, casino et paquet Litha restent tels quels.
- Pas de nouvelle dépendance hors polices `@fontsource`.

## Anti-objectifs (échec même si « ça marche »)

- Jargon avant explication (« jetons de mémoire », « souvenirs stabilisés » en vitrine).
- Régression d'accessibilité : WCAG 2.2 AA, clavier complet, `prefers-reduced-motion`, zoom 200 %, reflow à 320 px.
- Tests en baisse : couverture ≥ 85 % lignes et branches, vitest-axe sans violation.

## Approches considérées

- **A. Le musée d'abord (choisie).** Accueil simple : une phrase, un bouton « Entrer dans le musée en 3D », le plan des 6 salles. Jeux regroupés dans « Activités ». Menu à 4 entrées.
- B. La 3D comme page d'accueil : spectaculaire, mais risquée en 3 h et pour l'accessibilité.

## Identité visuelle : la signalétique d'un musée

- **Couleurs** (tokens dans `apps/web/src/design/tokens.css`) : fond « blanc de galerie » `#f2f4f1`, surfaces blanches, encre `#10201b`, vert galerie `#1d5a47` pour l'action (les murs de la 3D), laiton `#a8792c` en filet décoratif uniquement. Une couleur par salle : `--room-<roomId>` (texte blanc lisible dessus).
- **Typographie** : titres en Archivo à largeur étendue (`--font-display`, `font-stretch: var(--font-display-stretch)`), texte courant en Atkinson Hyperlegible Next. Pas de capitales décoratives, pas de mot unique mis en couleur dans un titre.
- **Principes** : l'élément mémorable est le **plan du musée** (accueil). Tout le reste est calme : texte aligné à gauche, lignes < 80 caractères, bordures fines, un seul rayon d'angle discret. Le mouvement ne répond qu'aux actions du visiteur.

## Architecture de l'information

| Menu | Adresse | Contenu |
|---|---|---|
| Le musée | `/salles` | les 6 salles (couleur, nombre d'œuvres), puis la frise, les parcours guidés et la recherche |
| Visite 3D | `/visite-3d` | visite à la première personne + alternative 2D |
| Activités | `/activites` | Casino du Temps, Argus le détective, Café Litha : ce qu'on y fait, en une phrase chacun |
| Livre d'or | `/livre-dor` | souvenirs des visiteurs et des assistants IA |

Pied de page : accessibilité et réglages, crédits, espace jury, recherche, profil. Toutes les adresses existantes restent valides.

## Ce qui reste au constructeur

Mise en page détaillée de chaque page, textes d'interface, contrôles tactiles de la 3D.
