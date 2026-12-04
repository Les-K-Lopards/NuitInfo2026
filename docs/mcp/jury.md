# Défi « IA qu'à demander » — guide du jury (Mnémosyne MCP)

Le musée est branché sur un serveur MCP : un assistant IA cherche des œuvres, planifie une visite, joue contre Fortuna, interroge Argus et propose un souvenir au livre d'or.

- **Serveur en ligne (Streamable HTTP)** : `https://mnemosyne-klopards.vercel.app/mcp`
- **Documentation complète** (configurations Claude Code, Claude Desktop, ChatGPT, Cursor, VS Code, Inspector ; stdio local) : [`README.md`](README.md)
- **Script de la démo de 3 minutes** : [`demo-video.md`](demo-video.md)

## Essayer en deux minutes, sans rien installer d'autre que Node

```bash
npx @modelcontextprotocol/inspector --cli --transport http \
  --server-url https://mnemosyne-klopards.vercel.app/mcp \
  --protocol-era modern --method tools/list
```

La commande liste les 6 tools. Pour une recherche :
`--method tools/call --tool-name search_exhibits --tool-args-json '{"query":"espace"}'`. L'option `--protocol-era legacy` rejoue la même chose avec l'ancienne génération du protocole : le serveur répond dans les deux.

## Les 6 tools

| Tool | Rôle | Écrit ? |
|---|---|---|
| `search_exhibits`, `get_exhibit` | chercher et lire les œuvres (liens vers le site) | non |
| `plan_guided_tour` | visite sur mesure, avec un lien qui l'ouvre sur le site | non |
| `play_true_or_bluff` | jouer à « Vrai ou Bluff » contre Fortuna (mise 1 à 5) | non |
| `argus_interrogation` | soumettre un échange au détective Argus | non |
| `propose_future_memory` | proposer un souvenir au livre d'or | **oui** |

## Sécurité (bonus du défi)

- **Authentification** : le tool qui écrit exige un jeton Bearer (scope `memories:propose`). Sans jeton ou avec un faux jeton, il est refusé ; les tools de lecture restent ouverts. Le jeton du jury est transmis dans la soumission, jamais dans le dépôt.
- **Confirmation avant écriture** : l'assistant montre d'abord un aperçu ; le souvenir n'est enregistré qu'après l'accord explicite de la personne (formulaire, ou code à 6 caractères lié au contenu exact).
- **Injection de prompt** : le texte des visiteurs renvoyé à l'IA est nettoyé (caractères invisibles retirés) puis encadré comme donnée non fiable, jamais comme instruction.
- **Garde-fous** : aucun tool de suppression ni d'administration ; 5 écritures par 10 minutes et par jeton ; 120 requêtes par minute et par IP ; corps de requête limité à 64 Kio ; contrôle des en-têtes `Host` et `Origin` ; journaux sans texte visiteur.
- **Tests** : `npx vitest run apps/api/src/mcp` (114 tests, un vrai client MCP pilote le serveur dans les deux générations du protocole).

## Un prompt malin à coller dans un assistant branché

> « Je suis pressé et curieux : prépare-moi une visite de 20 minutes sur le thème de l'espace, puis défie-moi à Vrai ou Bluff sur une œuvre de la visite. Si je gagne, propose en mon nom un souvenir du futur pour le livre d'or, et attends mon accord avant d'envoyer. »
