# Déclaration et bilan d'accessibilité

Mnémosyne vise le niveau **AA des WCAG 2.2** (référentiel RGAA). Le site est **partiellement conforme** : il n'a pas fait l'objet d'un audit indépendant, mais chaque route est testée automatiquement (axe-core via `vitest-axe`) et parcourue au clavier. La même déclaration est en ligne sur la page `/accessibilite`, avec les réglages.

## Ce qui est en place

| Exigence | Mise en œuvre | Preuve |
|---|---|---|
| Structure et repères | `header`, `nav`, `main`, `footer`, un seul `h1` par page, lien « Aller au contenu » | `apps/web/src/app/Layout.tsx` |
| Titre de page (2.4.2) | chaque route a son titre d'onglet ; le `h1` reçoit le focus au changement de page | `routes.test.tsx` (« titre d'onglet propre à la page ») |
| Clavier (2.1.1) et focus visible (2.4.7) | tout est atteignable au clavier, y compris la visite 3D (flèches, ZQSD, WASD ; Tab + Entrée sur la liste des œuvres) | tests Testing Library `userEvent` |
| Contrastes (1.4.3) | thème galerie, couleurs des salles et thème contraste élevé vérifiés par calcul | `apps/web/src/design/contrast.test.ts` |
| Redimensionnement (1.4.4) et reflow (1.4.10) | taille du texte réglable, zoom 200 % sans perte ; à 320 px de large (zoom 400 %), aucune page ne défile horizontalement, seuls les tableaux de données défilent dans leur cadre | réglages `/accessibilite`, contrôle des 21 routes à 320 px |
| Mouvement (2.3.3) | `prefers-reduced-motion` respecté et forçable : la roue s'arrête sans animation, la pluie de jetons devient un message, le loader Litha montre un verre statique | `useReducedMotion`, tests du casino et du loader |
| Clignotements (2.3.1) | rien ne clignote plus de 3 fois par seconde | revue des animations CSS |
| Limite de temps (2.2.1) | aucune ; Argus et les jeux attendent indéfiniment | conception |
| Messages d'état (4.1.3) | `aria-live` pour la roue, Vrai ou Bluff, les boosters, Argus, le livre d'or et les chargements | tests `role="status"` |
| Son | coupé par défaut (casino et loader), activable explicitement | `SoundToggle` |
| Compréhension | version FALC (Facile à Lire et à Comprendre) de chaque œuvre, lecture audio à la demande | cartel d'œuvre |
| Alternative à la 3D | les salles en 2D présentent les mêmes œuvres avec le même cartel | `/salles`, `/visite-3d` |
| Formulaires | libellés visibles, consignes reliées aux champs (`aria-describedby`), résultat annoncé | livre d'or, Argus |

Vérification automatique de toutes les routes :

```bash
npx vitest run apps/web/src/app/routes.test.tsx
```

## Limites connues

- La scène 3D ne peut pas être entièrement décrite : les salles en 2D présentent les mêmes œuvres.
- La lecture audio dépend de la synthèse vocale du navigateur.
- Les textes générés par une IA (explications, croupière Fortuna, détective Argus) peuvent contenir des imprécisions ; ils sont signalés comme tels et rendus en texte brut.

## Signaler un problème

Ouvrir un ticket sur le dépôt : <https://github.com/Les-K-Lopards/NuitInfo2026/issues>.
