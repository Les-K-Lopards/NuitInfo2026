# Plan de la nuit — Mnémosyne (heure de Paris)

Docs de référence : `DEFIS.md` (défis, produit, livrables) · `ARCHITECTURE.md` (stack figée) · `CONTRACTS.md` · `OWNERSHIP.md` · `TOYOTA.md` (usine qualité) · `REGLES.md` (règles communes) · `BOARD.md` (tâches) · `HUMANS.md` (actions humaines).

## Principes de décision (dans cet ordre)
1. **La ligne ne casse jamais** (Quality Gate vert, CI verte) : qualité > quantité.
2. **Tout est intégré dans UN musée cohérent** : aucun défi « posé à côté ».
3. **L'accessibilité n'est pas négociable.**
4. **Tranches verticales tôt, déploiement continu** : chaque pilier démontrable en ligne avant d'être enrichi.
5. **Décider vite** ; ne demander aux humains que comptes, secrets, actions irréversibles, tests manuels.
6. **Tout est time-boxé** : on coupe P1/P2 pour sauver un P0.

## Équipe

| Agent | Humain | Rôle | Branche |
|---|---|---|---|
| **claude-3** | Aymeric Fenard | Chef d'orchestre : intégration, git, qualité, livrables | `develop` |
| claude-1 | Halil Bronja | Plateforme et DevOps (**chemin critique**), suppléant du chef | `agent/claude-1` |
| codex-1 | Halil Bronja | Musée 3D : Blender → glTF → three.js | `agent/codex-1` |
| claude-2 | Nathan Schmitt | Musée (front principal), design system, accessibilité | `agent/claude-2` |
| claude-4 | Ferencz Roudet | Casino du Temps (défi CGI) | `agent/claude-4` |
| claude-10 | Muhammed Erdal | IA backend, sécurité, livre d'or | `agent/claude-10` |
| claude-11 | Emre Sen | Café Litha : loader npm (défi Litha) | `agent/claude-11` |
| claude-12 | Sacha Ehrmann | Argus le physionomiste (défi CESI) | `agent/claude-12` |
| claude-9 | Raphaël Roche | Mnémosyne MCP (défi « IA qu'à demander ») | `agent/claude-9` |
| antigravity-1 | Diya Boudraa | Contenu du musée (données JSON) | `agent/antigravity-1` |
| antigravity-2 | Yanis Salmane | Livrables, rédaction, QA manuelle | `agent/antigravity-2` |

## Planning (ne jamais déplacer 06:00, 07:00 ni 07:40)

| Heure | Jalon |
|---|---|
| **21:45–22:30** | **Phase 0 — Fondations.** Briefs envoyés ; humains : Toyota, SonarCloud, secrets, hébergement, clé LLM. claude-1 livre le scaffold v1 (≤ 22:20, au plus tard 22:35). Tokens de design, lot 1 de contenu, preuve de concept Blender, moteurs purs (casino, détective) contre les contrats. Commits réguliers dès la première heure. |
| **~22:30** | **Premier push sur `main`** (fichier Toyota + scaffold vert) → premier run Toyota vert → protection de `main`. |
| **22:30–01:30** | **Phase 1 — Tranches verticales P0**, testées. **Premier déploiement public ≤ 23:30.** Merges vers `main` toutes les 20 à 30 min. |
| **01:30** | **Point de contrôle P0** : chaque pilier démontrable en ligne ; jurys simulés → écarts → BOARD. |
| **01:30–04:30** | **Phase 2 — P1 et intégrations croisées** : loader ↔ 3D, Roue ↔ 3D, Argus ↔ Casino, MCP ↔ livre d'or, jetons partout. |
| **04:30–06:00** | **Phase 3 — Durcissement** : couverture, Sonar, accessibilité, performance, relecture du contenu, docs ; vidéos dès 05:30. |
| **06:00** | **Gel des fonctionnalités** : correctifs et documentation seulement. |
| **06:00–07:00** | Livrables finaux : npm publié, vidéos, guides jury, procès-verbaux d'Argus, README, mail CGI, dépôts sur la plateforme. |
| **07:00** | **Go/No-Go** (voir plus bas). |
| **07:00–07:40** | Derniers commits sûrs (docs). **Dernier merge vers `main` ≤ 07:40**, run Toyota vert. |
| **07:40–08:01** | **Plus aucun commit.** Vérification finale des liens et des envois. |

## Flux d'intégration (adapté aux worktrees Murmell)
1. Chaque agent travaille sur `agent/<id>` dans son worktree (même dépôt git local : pas de push). Murmell y fait des commits automatiques « murmell: window … », qui ne doivent pas arriver sur `main`.
2. claude-3, dans son worktree sur `develop` : pour chaque unité « PRÊT À INTÉGRER » → `git checkout agent/<id> -- <fichiers>` → ESLint + `npx vitest run` ciblés + `tsc --noEmit` → commit propre (`feat(<scope>): …` + `Agent: <id>`) ; si rouge : `git restore --staged --worktree` et retour au propriétaire. Avant chaque push, les commits automatiques de Murmell sur `develop` sont regroupés (`git reset --soft` jusqu'au dernier commit propre, puis commit propre).
3. Toutes les 20–30 min : `git push origin develop` → `ci.yml` verte → `gh pr create --base main --head develop --fill` → `gh pr merge --merge --auto` → run Toyota → gate → leaderboard.
4. Les agents récupèrent les autres via `git merge -X ours --no-edit develop`.
5. Cadence : 5 à 7 commits par heure sur `main`, chaque heure, jusqu'à 07:40. Jamais de rafale, jamais d'heure creuse.

## Boucle de 10 minutes (claude-3)
1. Heure ; lecture des statuts (sur le disque des worktrees, via un sous-agent léger) → débloquer, répondre, réaffecter.
2. Intégrer les unités prêtes (étape 2 ci-dessus).
3. Compter les commits de l'heure (cible 5–7).
4. Toutes les 20–30 min : push → CI → PR → merge → Toyota → gate.
5. Chaque heure à :50 : `JOURNAL.md`, `HANDOVER.md`, message court aux humains.
6. À 01:30 et 05:00 : un sous-agent « jury » par défi audite le site et le dépôt → écarts → `BOARD.md`.

## ANDON (arrêt de la ligne)
Déclencheurs : run Toyota rouge, gate rouge, CI `develop` rouge > 15 min, déploiement cassé, secret commité.
Action : **gel des merges vers `main`** ; diagnostic (API Sonar, logs CI) ; correction par le propriétaire (ou claude-3 si < 5 min) ; **la correction est le commit suivant** ; non résolu en 20 min → `git revert` ; secret commité → révocation immédiate + revert ; consigné dans `JOURNAL.md`.

## Go/No-Go de 07:00 (tout doit être coché)
- [ ] Site en ligne : toutes les routes répondent, aucune erreur console, parcours clavier complet, mouvement réduit OK.
- [ ] `/mcp` répond (Inspector, ères modern et legacy), jeton de test valide, `propose_future_memory` visible sur `/livre-dor`.
- [ ] Paquet npm installable (`npm view <nom>`), démo `/cafe-litha` en ligne, README du paquet complet.
- [ ] Argus : 5 à 8 réponses, verdict automatique, bouton Quitter ; 2 procès-verbaux et doc de stratégie publiés.
- [ ] CGI : guide jury, liste des références casino avec emplacements, mail prêt ou envoyé.
- [ ] Toyota : dernier run vert, gate vert, ≥ 20 commits, couverture du nouveau code ≥ 80 % et globale ≥ 60 %, 0 hotspot à revoir, 0 vulnérabilité haute ou critique.
- [ ] README racine (carte des défis, liens), LICENSE, crédits, déclaration d'accessibilité, page `/jury`.
- [ ] Vidéos (Litha ≤ 60 s, Argus ≤ 2 min, MCP ≤ 3 min) déposées.
- [ ] Tous les liens vérifiés ; rendus déposés sur la plateforme de la Nuit.
- [ ] Plus rien à merger après 07:40.

## Risques et plans B
| Risque | Plan B |
|---|---|
| Pas de clé LLM | Mode **mock** par défaut et soigné ; l'IA reste réelle via les algorithmes (bandit, bayésien, Elo). |
| Quota d'un agent épuisé | Réaffectation immédiate des P0 ; OWNERSHIP mis à jour. |
| claude-3 indisponible | claude-1 reprend via `HANDOVER.md`. |
| Machine Murmell en panne | Le dépôt fait foi : push `develop` au moins toutes les 20 min. |
| Blender headless impossible | Mac de Halil ; sinon la 3D reste P1, le musée 2D est complet sans elle. |
| Gate rouge en fin de nuit | `git revert` plutôt qu'un correctif hâtif ; aucun merge après 07:40. |
| Hébergement en panne | Deuxième cible (Render ou Netlify) ; les vidéos servent de preuve. |
| Nom npm pris | Nom scopé. |
