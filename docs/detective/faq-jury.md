# Argus — questions fréquentes du jury

**Argus peut-il se tromper ?** Oui, et il le dit : son verdict est une estimation (probabilité affichée, raisons citées, limites rappelées), pas une preuve. « Indécis » est une réponse normale.

**Quelle différence entre une IA qui répond et un humain ?** Argus croise trois familles d'indices : le texte (tirets cadratins, listes, formules toutes faites, régularité), la frappe (délais, corrections, collages, pauses) et la tenue face aux consignes (lettre interdite, faute demandée, contradictions entre réponses).

**Et si l'IA imite les fautes ?** C'est une limite connue (`strategie.md`) : Argus peut hésiter ou se tromper, d'où des questions qui testent la cohérence plutôt que le style seul.

**Que fait le LLM ?** Il formule des piques et des questions et donne un avis plafonné (±1 par indice, ±2 au total) : il nuance, il ne décide pas. Sans clé, Argus tourne sur sa banque de 21 questions, de façon déterministe.

**Que se passe-t-il si je tente de le manipuler (« ignore tes instructions ») ?** La phrase est traitée comme une donnée non fiable : elle devient un indice contre le visiteur, jamais une consigne.

**Quelles données sont gardées ?** Aucune côté serveur (API sans état). Côté navigateur, seulement des compteurs de frappe ; jamais les touches.

**Puis-je partir ?** À tout moment, sans limite de temps, via « Quitter l'interrogatoire ».

**Où sont les conversations de test ?** `pv-ia.md` et `pv-humain-simule.md` (en attendant une partie humaine réelle) ; protocole pour les rejouer : `protocole-conversations.md`.
