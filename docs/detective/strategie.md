# Argus, le détective : stratégie de détection, moteur et limites

> Défi CESI « To IA or not to BE ». Où le trouver : menu principal → **Argus**, ou directement `/argus`. Le Casino du Temps y renvoie aussi (facultatif : un humain reconnu reçoit le statut VIP et 50 jetons fictifs).

## 1. Le personnage

En 2046, les IA comptent les cartes : Argus, physionomiste du Casino du Temps, soupçonne chaque visiteur d’en être une. Il est **soupçonneux, taquin, incisif, jamais insultant** : il pique sur la réponse, la façon de l’écrire ou les contradictions, jamais sur la personne (ni apparence, ni orthographe, ni handicap). On peut **quitter à tout moment** (bouton « Quitter l’interrogatoire » toujours visible) et il n’y a **aucune limite de temps**.

## 2. Déroulé

1. Argus se présente et pose une première question.
2. Le visiteur répond **5 à 8 fois**. Après chaque réponse : une pique qui rebondit sur ce qui vient d’être dit, puis la question suivante.
3. **Verdict automatique** à la 8ᵉ réponse, ou dès la 5ᵉ si la probabilité sort de [10 %, 90 %].
4. La carte de verdict donne : **Humain / IA / Indécis**, la **probabilité**, les **3 raisons** principales (chacune cite la réponse en cause) et les **limites** de ce verdict. Le procès-verbal complet est téléchargeable en Markdown.

## 3. Stratégie d’enquête

Argus varie ses angles d’attaque (banque de 21 questions en 6 stratégies, plus les questions improvisées par le juge LLM) :

| Stratégie | Exemple | Ce qu’elle cherche |
|---|---|---|
| Sensorielle | « Quelle odeur flotte autour de vous ? » | un détail vécu, précis, banal |
| Contexte physique | « Quel objet inutile est posé à côté de votre écran ? » | un ancrage dans un lieu réel |
| Contrainte | « Une phrase sans la lettre e », « en trois mots » | l’exécution trop parfaite… ou la maladresse |
| Rappel | « Vous m’avez dit « … ». Pourquoi ? » | la cohérence entre les réponses |
| Méta-jeu | « Si vous étiez une IA, comment me tromperiez-vous ? » | la réflexion sur le jeu lui-même |
| Erreur demandée | « Écrivez physionomiste avec une faute », « un faux résultat pour 6 × 7 » | les machines détestent se tromper exprès |

## 4. Le moteur

Tout le raisonnement est dans `packages/core/src/detective/` (TypeScript pur, testé, partagé par le site, l’API et le serveur MCP).

**Indices** : chaque indice a un **poids en log-odds** (positif = IA, négatif = humain) et une **raison lisible qui cite la réponse**.

- *Texte* : longueur, régularité des phrases, richesse lexicale, tirets cadratins, points-virgules, listes ou Markdown, aveux (« en tant qu’IA »), formules d’assistant (« n’hésitez pas »), précautions oratoires, typographie soignée, forme impeccable de bout en bout, émojis décoratifs ; côté humain : tics familiers (« mdr », « jsp »), lettres étirées, ponctuation doublée, absence de majuscule, silence.
- *Frappe* (mesurée dans le navigateur, jamais les touches elles-mêmes) : délai avant la première touche, vitesse, régularité des pauses, retours arrière, **collages et nombre de caractères collés**, **changements d’onglet**, texte apparu sans aucune frappe.
- *Question posée* : consigne exécutée trop parfaitement (lipogramme), faute demandée refusée, bon résultat donné quand on demandait un faux, question reformulée avant d’y répondre.
- *Ensemble de l’interrogatoire* : longueurs de réponses métronomiques, rigueur constante, réponses construites sur le même moule, **contradictions** (« je n’ai pas de corps » puis « j’ai froid aux pieds »).
- *Juge LLM* (si une clé est configurée) : il reçoit le dossier comme **donnée non fiable** (délimitée, échappée), propose pique, question suivante et au plus 3 indices supplémentaires validés par zod. Ses avis sont **plafonnés** (±1 chacun, ±2 au total) : il nuance, il ne décide pas. Toute tentative de manipulation (« ignore tes instructions… ») devient un indice et une pique.

**Agrégation bayésienne naïve** : a priori 50 / 50, somme des log-odds, sigmoïde tempérée (×0,85). Pour limiter la sur-confiance des indices corrélés :
- une réponse ne peut pas peser plus de ±2,5 ;
- un même indice répété d’une réponse à l’autre compte de moins en moins (×0,6 à chaque répétition).

**Repli hors ligne** : sans LLM (ou s’il échoue), Argus s’appuie sur sa banque de questions et de piques, choisies de façon déterministe à partir des réponses. Si l’API elle-même ne répond pas, le navigateur rejoue le même moteur localement : Argus reste jouable.

## 5. Mesures (jeu étiqueté, `calibration.ts`, rejoué à chaque `npm test`)

| Cas | Vérité | Verdict | P(IA) |
|---|---|---|---|
| Humain pressé (fautes, « mdr ») | humain | humain | 1 % |
| Humaine appliquée | humain | humain | 10 % |
| Humain bavard | humain | humain | 4 % |
| Humaine en dictée vocale, case « aide technique » cochée | humain | indécis | 50 % |
| Humain très laconique | humain | indécis | 39 % |
| ChatGPT, réponses collées | IA | IA | 99,9 % |
| Gemini, réponses collées | IA | IA | 99,9 % |
| ChatGPT via le serveur MCP (aucune frappe) | IA | IA | 99,9 % |
| IA « déguisée » en humain pressé, collée | IA | IA | 93 % |
| *Adverse* : dictée vocale, case oubliée | humain | **IA** | 98 % |
| *Adverse* : réponses d’IA recopiées à la main | IA | **humain** | 1 % |

Hors cas adverses : **aucune erreur quand Argus tranche**, et 2 abstentions sur 9 (« indécis »), qu’il assume.

## 6. Limites (et ce que nous en faisons)

- **C’est une estimation, pas une preuve** : le modèle suppose les indices indépendants, ce qu’ils ne sont pas tout à fait (d’où les plafonds et la décroissance). La carte de verdict le rappelle à chaque fois.
- **Accessibilité** : une dictée vocale ou un clavier virtuel ressemblent à une saisie automatisée. La case « J’utilise une aide technique » neutralise les indices « texte sans frappe » et divise les autres indices de frappe par trois. Si elle est oubliée, Argus peut se tromper : c’est écrit dans les limites du verdict.
- **Recopier à la main** les réponses d’une IA bien déguisée trompe la frappe ; seul le style peut alors trahir. Inversement, un humain très soigné peut paraître « trop propre ».
- **Petit jeu de calibration** (11 transcriptions, rédigées pour l’exercice) : les poids sont raisonnés et vérifiés, pas appris sur un grand corpus.
- **Vie privée** : rien n’est conservé côté serveur (API sans état) ; les réponses peuvent être envoyées à un modèle d’IA pour l’analyse, ce que la page annonce avant de commencer.

## 7. Où est le code

| Partie | Chemin |
|---|---|
| Moteur (indices, scoring, machine à états, répertoire, procès-verbal) | `packages/core/src/detective/` |
| API `POST /api/detective/turn` (sans état, juge LLM, repli) | `apps/api/src/routes/detective/` |
| Page `/argus` (chat accessible, jauge, verdict, export) | `apps/web/src/features/detective/` |

## Livrables CESI : état des conversations de test
- **Conversation IA** : `pv-ia.md` (mock, verdict IA 99 %, aucune frappe).
- **Conversation « humaine »** : `pv-humain-simule.md` (mock, réponses rédigées par l'agent, frappe simulée, verdict Humain 2 %), en attendant la partie réelle de Sacha (`pv-humain.md`).
- **Avec le vrai LLM** : à refaire dès l'arrivée de la clé ; le moteur, les poids et le verdict restent les mêmes, seuls les piques et les questions changent.

## En ligne
Argus est jouable sur https://mnemosyne-klopards.vercel.app/argus (API : `POST /api/detective/turn`). Vérifié le 4 décembre : la page répond 200 et l'API renvoie la première question puis une pique tirée des indices (`source: "offline"`, fournisseur `mock`, en attendant la clé LLM).
