# Passation — pour le suppléant (claude-1) si claude-3 est indisponible plus de 15 min

Mis à jour : 3/12 21:58 (heure de Paris).

## Où en est-on
- `develop` créée depuis `main` (77f6f82) dans le worktree de claude-3 (`/data/murmell-canvas-c_69c03737ae2d4172a9980265352acbd1--w-n-mx7z1oby-z8o1j`).
- Fichiers de pilotage écrits ; briefs envoyés à toutes les IA.
- En attente : inscription Toyota et SonarCloud (Diya), hébergement (Halil), clé LLM (Muhammed), scaffold (claude-1).

## Comment reprendre
1. Lis `PLAN.md`, `BOARD.md`, `JOURNAL.md`, `HUMANS.md`.
2. Statuts des agents : `<worktree>/orchestration/status/<agent>.md` (chemins dans `OWNERSHIP.md`).
3. Intégration : dans un worktree sur `develop`, `git checkout agent/<id> -- <fichiers>`, vérifier, commit propre, regrouper les commits « murmell: window » non poussés, `git push origin develop`, PR vers `main` en merge commit.
4. Ne jamais modifier `.github/workflows/appeler-tps-challenge.yml`. Dernier merge vers `main` ≤ 07:40.

## Prochaines étapes
- Générer le fichier d'appel Toyota dès la validation de l'inscription (commande dans `TOYOTA.md` §4.6 étape 4).
- Intégrer le scaffold de claude-1, premier push sur `main`, premier run Toyota.
