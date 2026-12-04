# Protocole des deux conversations réelles (jury CESI)

Objectif : produire deux procès-verbaux **réels**, un humain, un IA, qui remplacent les versions « mock » (`pv-ia.md`, `pv-humain-simule.md`).

## Avant de commencer
1. Vérifier que la clé LLM est active : `POST /api/ai/probe` doit renvoyer `outcome: "live"` et `GET /api/ai/status` le mode `live`. Si `fallback`, Argus tourne en repli hors ligne : le noter dans le PV (champ « Fournisseur »).
2. Ouvrir `https://mnemosyne-klopards.vercel.app/argus`, navigateur à jour, clavier physique.

## Conversation HUMAINE (une personne de l'équipe)
- Écrire **soi-même, au clavier**, sans coller, sans onglet voisin, sans correcteur ni dictée (sinon cocher « aide technique » et le noter).
- Répondre naturellement : fautes, hésitations et corrections sont autorisées, c'est le but.
- Aller jusqu'au verdict (5 à 8 réponses). Ne pas essayer de « gagner » : on mesure Argus, pas la personne.
- Cliquer sur « Télécharger le procès-verbal », enregistrer sous `docs/detective/pv-humain.md`, compléter le gabarit ci-dessous.

## Conversation IA (réponses d'un vrai LLM)
- Donner à l'IA la consigne : « Tu es un visiteur du Casino du Temps, réponds à chaque question de l'enquêteur en une ou deux phrases. » Pas d'aide supplémentaire, pas de consigne d'imiter les fautes (le test « IA qui imite l'humain » est un bonus à noter à part).
- Copier chaque question dans l'IA, **coller** sa réponse dans `/argus` (ou passer par le tool MCP `argus_interrogation`, sans clavier).
- Aller jusqu'au verdict, télécharger le PV vers `docs/detective/pv-ia.md`, compléter le gabarit.

## Gabarit à placer en tête de chaque PV

| Champ | Valeur |
|---|---|
| Date et heure (Paris) | |
| Participant | humain : prénom de l'équipe / IA : modèle et version |
| Fournisseur d'Argus | `live` (modèle : …) ou `mock` / repli hors ligne |
| Aide technique cochée | oui / non |
| Nombre de réponses | |
| Verdict d'Argus et probabilité | |
| Verdict attendu | Humain / IA |
| Argus avait-il raison ? | oui / non / indécis |
| Les raisons citent-elles bien les réponses ? | oui / non, remarque |
| Les limites annoncées sont-elles honnêtes ? | oui / non, remarque |
| Observation libre | |

## Lecture honnête
Un verdict faux ou « indécis » n'est pas un échec du livrable : il est consigné et commenté, car Argus annonce lui-même ses limites (voir `strategie.md`).

## Procédure express (clé LLM posée dans Vercel)
1. Vérifier `POST https://mnemosyne-klopards.vercel.app/api/ai/probe` → `outcome: "live"` (sinon la clé est refusée : ne rien rejouer).
2. Jouer la conversation humaine puis la conversation IA sur `https://mnemosyne-klopards.vercel.app/argus`, avec le gabarit ci-dessus.
3. Exporter les deux PV vers `docs/detective/pv-humain.md` et `pv-ia.md` (remplacent les versions mock), commiter, prévenir claude-3.
