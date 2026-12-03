# Conversation n° 2 — réponses « humaines » (fournisseur mock, repli hors ligne)

> **Honnêteté.** Ces réponses ont été rédigées par l'agent Argus (une IA) dans le style d'un humain, et les signaux de frappe (délais, retours arrière, pauses irrégulières) sont **simulés**. Ce n'est donc **pas** une vraie partie humaine : c'est le test du moteur sur un profil « humain ». La vraie partie, jouée au clavier sur `/argus` puis exportée, remplacera ce fichier dans `docs/detective/pv-humain.md`.
> Fournisseur : `mock` (repli déterministe, aucun appel réseau). À refaire avec le vrai LLM quand la clé arrivera.

# Procès-verbal d’interrogatoire — Argus, physionomiste du Casino du Temps

Date : 3 décembre 2026 · Réponses : 5

## Verdict

**Humain** — probabilité d’être une IA : **2 %**

Raisons principales :
1. Réponse 1 : 2 retours arrière : ça hésite, ça se corrige.
1. Réponse 5, « …e prendre pour un robot mais j'ai trop de fautes pour ça lol » : tic de langage familier « lol ».
1. Réponse 2 : pauses irrégulières entre les touches, comme quelqu’un qui réfléchit.

Limites reconnues :
- Estimation d’un modèle naïf qui suppose les indices indépendants : c’est un faisceau de présomptions, pas une preuve.
- Un humain qui écrit avec soin, ou une IA à qui l’on demande d’imiter les fautes, peut tromper ces indices.
- Verdict rendu dès la réponse 5, faute de doute raisonnable : quelques questions de plus auraient pu nuancer.

## Interrogatoire

### Réponse 1

**Argus :** Halte. Argus, physionomiste du Casino du Temps. En 2046, les IA comptent les cartes, alors je trie les visiteurs. Cinq à huit questions, et je saurai ce que vous êtes. Vous pouvez partir quand vous voulez, sans rancune. Qu’avez-vous mangé en dernier, et c’était bon ou décevant ?

> des pâtes au pesto d'hier soir, un peu trop salées honnêtement

Indices relevés :
- -0.30 — Réponse 1, « des pâtes au pesto d'hier soir, un peu trop salées honnêteme… » : ni majuscule ni ponctuation finale, écrit à la volée.
- -0.30 — Réponse 1 : rythme de frappe humain (4.4 caractères par seconde).
- -0.60 — Réponse 1 : 2 retours arrière : ça hésite, ça se corrige.

### Réponse 2

**Argus :** Vous vous êtes corrigé plusieurs fois. Hésitant, comme un humain… ou comme quelqu’un qui veut le paraître. Sans regarder l’heure : il est quelle heure, à votre avis ?

> hmm vers 22h40 je dirais, la lumière de l'écran me trompe

Indices relevés :
- -0.18 — Réponse 2, « hmm vers 22h40 je dirais, la lumière de l'écran me trompe » : ni majuscule ni ponctuation finale, écrit à la volée.
- -0.18 — Réponse 2 : rythme de frappe humain (4.5 caractères par seconde).
- -0.36 — Réponse 2 : 3 retours arrière : ça hésite, ça se corrige.
- -0.40 — Réponse 2 : pauses irrégulières entre les touches, comme quelqu’un qui réfléchit.

### Réponse 3

**Argus :** Ni majuscule ni point : vous écrivez comme on parle. Noté. Répondez en trois mots exactement : pourquoi êtes-vous venu au casino ?

> bon alors... aujourd'hui j'ai raté mon bus, cherché mes clés dix minutes, et mangé du pain sec. j'ai bien le droit d'utiliser des e ?? ah mince

Indices relevés :
- -0.30 — Réponse 3, « bon alors... aujourd'hui j'ai raté mon bus, cherché mes clés… » : phrases de longueurs très irrégulières, rythme humain.
- -0.11 — Réponse 3, « bon alors... aujourd'hui j'ai raté mon bus, cherché mes clés… » : ni majuscule ni ponctuation finale, écrit à la volée.
- -0.30 — Réponse 3, « …du pain sec. j'ai bien le droit d'utiliser des e ?? ah mince » : ponctuation expressive doublée.
- -0.11 — Réponse 3 : rythme de frappe humain (4.7 caractères par seconde).
- -0.24 — Réponse 3 : pauses irrégulières entre les touches, comme quelqu’un qui réfléchit.

### Réponse 4

**Argus :** Vos phrases ont toutes la même taille. Coupées à la machine ? « bon alors... aujourd'hui j'ai raté mon… »… Et ça vous a fait quoi, franchement ?

> franchement ça m'a fait rire toute seule dans le salon, un truc bête

Indices relevés :
- -0.06 — Réponse 4, « franchement ça m'a fait rire toute seule dans le salon, un t… » : ni majuscule ni ponctuation finale, écrit à la volée.
- -0.06 — Réponse 4 : rythme de frappe humain (4.7 caractères par seconde).

### Réponse 5

**Argus :** Tranquille, ce rythme. Presque reposant. Quelle question auriez-vous détesté que je vous pose ?

> 7 sur 10, tu as l'air de me prendre pour un robot mais j'ai trop de fautes pour ça lol

Indices relevés :
- -0.04 — Réponse 5, « 7 sur 10, tu as l'air de me prendre pour un robot mais j'ai… » : ni majuscule ni ponctuation finale, écrit à la volée.
- -0.60 — Réponse 5, « …e prendre pour un robot mais j'ai trop de fautes pour ça lol » : tic de langage familier « lol ».
- -0.04 — Réponse 5 : rythme de frappe humain (4.8 caractères par seconde).
- -0.22 — Réponse 5 : 3 retours arrière : ça hésite, ça se corrige.
- -0.14 — Réponse 5 : pauses irrégulières entre les touches, comme quelqu’un qui réfléchit.

## Dernier mot d’Argus

« …e prendre pour un robot mais j'ai trop… »… Le parler d’un vrai bipède. Ou d’une IA bien déguisée. Verdict : humain, selon toute vraisemblance. Bienvenue au Casino du Temps, statut VIP offert.

---
Méthode : indices pondérés en log-odds (positif = IA), agrégés de façon bayésienne naïve à partir de 50 / 50. Estimation, pas preuve.
