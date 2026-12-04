# Dépannage du serveur MCP

Serveur : `https://mnemosyne-klopards.vercel.app/mcp`. Configuration des clients : [`README.md`](README.md). Guide de test : [`jury.md`](jury.md).

| Symptôme | Cause probable | Que faire |
|---|---|---|
| **401** (`jeton_invalide`) | Le jeton Bearer envoyé n'est pas reconnu par le serveur. | Vérifier l'en-tête `Authorization: Bearer <jeton>` (sans guillemets ni espace en trop). Pour lire seulement, retirer l'en-tête : les tools de lecture n'exigent aucun jeton. |
| **403** | L'en-tête `Host` ou `Origin` n'est pas autorisé (protection contre les attaques par DNS rebinding). | Utiliser l'URL publique du site. Un navigateur ne peut appeler `/mcp` que depuis ce domaine ; un client en ligne de commande n'envoie pas d'`Origin`. |
| **429** | Plus de 120 requêtes par minute depuis la même adresse IP. | Attendre une minute. |
| Requête refusée (erreur de taille) | Corps de requête supérieur à 64 Kio. | Raccourcir les arguments (au plus 64 éléments par liste). |
| `propose_future_memory` répond « Authentification requise » | Le tool écrit : il exige un jeton Bearer avec le scope `memories:propose`. | Remettre le jeton du jury dans la configuration du client. |
| Le tool d'écriture renvoie un aperçu et un code | C'est la confirmation : rien n'est encore enregistré. | Valider avec la personne, puis rappeler le tool avec le même contenu et le code reçu. Le code est lié au contenu exact et expire au bout de 10 à 20 minutes : en cas de doute, redemander un aperçu. |
| Refus au bout de 5 souvenirs | Limite de 5 écritures par 10 minutes et par jeton. | Attendre quelques minutes. |
| Le souvenir est refusé | La modération est celle du formulaire du site : titre de 3 à 80 caractères, année de 2006 à 2046, texte de 10 à 600 caractères, pseudo de 2 à 30 caractères (lettres, chiffres, espaces, tirets, points). | Corriger le champ indiqué dans le message d'erreur. |
| ChatGPT ne peut pas écrire | ChatGPT n'accepte pas d'en-tête fixe pour le jeton. | Les tools de lecture fonctionnent ; pour l'écriture, utiliser Claude, Cursor, VS Code ou l'Inspector. |
| Le client ne trouve pas le serveur | Mauvais transport ou URL sans `/mcp`. | Transport « HTTP » (Streamable HTTP), URL terminée par `/mcp`. |

## Vérifier le serveur à la main

```bash
npx @modelcontextprotocol/inspector --cli --transport http \
  --server-url https://mnemosyne-klopards.vercel.app/mcp \
  --protocol-era modern --method tools/list
```

Six tools sont attendus. Le serveur répond dans les deux générations du protocole (`--protocol-era modern` et `legacy`).
