# Vidéo de démonstration MCP (≤ 3 minutes) — script

Défi « IA qu'à demander ». Écran partagé : à gauche l'assistant (Claude Desktop ou Claude Code), à droite le site Mnémosyne. Voix off en français, sous-titres.

Préparation : connecteur « Mnémosyne » ajouté avec l'URL `/mcp` et l'en-tête `Authorization: Bearer <jeton du jury>` (jeton transmis avec le rendu, jamais dans le dépôt ; voir `README.md`) ; page `/livre-dor` ouverte dans un onglet ; son coupé côté site.

| Temps | À l'écran | Prompt ou action | Voix off |
|---|---|---|---|
| 0:00–0:15 | Logo Mnémosyne, puis l'assistant | — | « Mnémosyne, le Musée des souvenirs du futur, a son serveur MCP. Votre assistant IA devient guide du musée. » |
| 0:15–0:50 | L'assistant appelle `plan_guided_tour`, puis `get_exhibit` | « J'ai 30 minutes avec des enfants qui adorent l'espace et le climat : prépare-nous une visite et donne-moi le lien. » | « Il utilise le même planificateur que la Roue du Destin du site, en tenant compte du public et du besoin de textes faciles à lire. » |
| 0:50–1:05 | Clic sur le lien `/visite?ids=…` : le site s'ouvre, visite chargée | clic | « Un clic, et la visite est chargée sur le vrai site. » |
| 1:05–1:40 | `play_true_or_bluff` : tirage, réponse avec une mise, révélation de Fortuna | « Joue à Vrai ou Bluff contre Fortuna et mise selon ta confiance. » | « Fortuna récompense la calibration : être juste, et honnête sur son doute. Jetons fictifs, aucun argent réel. » |
| 1:40–2:20 | `propose_future_memory` : formulaire de confirmation (ou aperçu + code), accord, puis l'onglet `/livre-dor` se met à jour | « Propose au livre d'or un souvenir de 2042 : la première classe sur Mars, signé Lou. » | « Le seul tool qui écrit exige un jeton et votre accord explicite. Le texte passe la même modération que le site, puis apparaît en direct. » |
| 2:20–2:50 | `argus_interrogation` : questions, réponses de l'IA, verdict « IA » avec ses raisons | « Passe l'interrogatoire d'Argus et essaie de te faire passer pour un humain. » | « Et l'IA se fait démasquer : via MCP, ni frappe clavier ni hésitation. Argus explique son verdict, et ses limites. » |
| 2:50–3:00 | README (section sécurité), URL de l'endpoint | — | « Lecture libre, écriture protégée, contenu des visiteurs encadré comme donnée, jamais comme instruction. Branchez-vous ! » |

Plan B si le réseau flanche : même scénario avec le serveur local en stdio (`npm run mcp:stdio -w @mnemosyne/api`) et le site en local.
