# Script de la vidéo CESI (≤ 2 min) — « To IA or not to BE »

Format : capture d’écran du site déployé (https://mnemosyne-klopards.vercel.app/argus) + voix off. Deux passages réels devant Argus : un humain, puis une IA. Durée cible : 1 min 50.

| Temps | Image | Voix off |
|---|---|---|
| 0:00–0:10 | Hall de Mnémosyne, clic sur **Argus** dans le menu | « 2046. Au Casino du Temps, les IA comptent les cartes. Alors à l’entrée, il y a Argus, le physionomiste. » |
| 0:10–0:20 | Page `/argus` : intro, avertissement de confidentialité, case « aide technique », clic sur « Entrer » | « Cinq à huit questions, aucune limite de temps, et on peut partir quand on veut. » |
| 0:20–0:50 | **Passage humain** (Sacha tape lui-même, avec ses hésitations) : 2 questions, les piques qui rebondissent, la jauge qui descend | « Argus mesure ce qu’on écrit… et comment on l’écrit : hésitations, corrections, rythme. Jamais les touches elles-mêmes. » |
| 0:50–1:00 | Verdict **Humain** + « Statut VIP accordé, jetons offerts » | « Verdict argumenté : trois raisons qui citent mes réponses, et ses limites, honnêtement. » |
| 1:00–1:30 | **Passage IA** : réponses de ChatGPT collées (ou l’IA via le serveur MCP). Piques : « Un collage ? Vous avez donc un souffleur dans un autre onglet. », « Un tiret cadratin… », « Je vous demandais une erreur… » | « Collages, changements d’onglet, tirets cadratins, formules d’assistant, consignes exécutées trop parfaitement : le faisceau s’alourdit. » |
| 1:30–1:40 | Verdict **IA**, probabilité, les 3 raisons ; zoom sur « Limites » | « Il ne prétend pas avoir de preuve : c’est une estimation bayésienne, et il le dit. » |
| 1:40–1:50 | Export du **procès-verbal Markdown**, puis `docs/detective/strategie.md` | « Procès-verbal téléchargeable, stratégie et limites documentées. Humain ou IA ? Argus enquête, justifie… et doute. » |

## Préparation

- Site déployé, `LLM_PROVIDER` en ligne si possible (piques et questions improvisées), sinon le mode hors ligne suffit.
- Passage IA : préparer 5 réponses de ChatGPT dans un bloc-notes (les coller une à une), ou lancer le tool MCP `argus_interrogation`.
- Exporter les deux procès-verbaux et les déposer dans `docs/detective/` (`pv-humain.md`, `pv-ia.md`).
