# Défis, produit et livrables (référence commune)

> Extrait du plan du chef d'orchestre. Heures = heure de Paris.

## 1. Ce qu'on doit gagner

### 1.1 Échéance et règles générales
- **Fin : vendredi 4 décembre 2026, 08:01.** Les livrables doivent être en ligne et déposés **avant 07:30** par sécurité.
- Règles habituelles de la Nuit, à respecter par prudence : application **en ligne à la fin de la nuit** ; production sous **licence libre** (on prend **MIT**) ; uniquement des **ressources libres de droit** (polices OFL auto-hébergées, sons synthétisés, illustrations générées par nous, modèles 3D faits par nous) ; crédits listés.
- Dépôt unique (monorepo) : `https://github.com/Les-K-Lopards/NuitInfo2026` (public). Tout vit ici.

### 1.2 Le sujet national
« Créer **votre musée des réussites de l'Humanité** » : inventions, découvertes, innovations et aventures humaines de **2006 à 2046** (savants un peu fous, inventeurs du concours Lépine, collectifs passionnés, équipes engagées, hasards heureux). Visites guidées, salles thématiques, collections insolites, expositions permanentes ou éphémères. Récit : en tapant n'importe quoi dans le prompt d'une obscure IA, on a été projeté en 2046 ; de retour en 2026, **nos souvenirs du futur s'effacent et le temps presse**. Le musée doit être **ouvert à toutes et tous, accessible au plus grand nombre**, pour transmettre, inspirer et donner envie de construire cet avenir.

### 1.3 Les 5 défis
**A. CGI — « All in sur l'expérience utilisateur » (ergonomie et accessibilité).**
- Attendus : une fonctionnalité originale inspirée du casino (roulette, jetons, cartes, jackpot, bluff, probabilités…), **intégrée au projet principal**, avec une **vraie valeur pour l'utilisateur**, au moins une mécanique casino, une **composante IA intelligente**, **aucun argent réel**. « Une machine à sous dans un coin ne suffit pas. »
- Notation : pertinence ; intégration ; mécanique casino bien exploitée et détournée de façon originale ; IA utile (pas décorative) ; qualité d'expérience (design, fluidité, clarté) ; qualité technique (code, architecture : **le code sera lu**) ; **+1 point par référence casino supplémentaire** (easter eggs, 404 thématisée, mode aléatoire, avatars, sons…) ; **+1 si démo en ligne**.
- Rendu : lien Git + **mail à `defiCGI.nuitdelinfo@gmail.com`** avec un guide jury : où est la fonctionnalité et comment l'utiliser ; quelle mécanique et quelle valeur ; comment l'IA intervient (modèle, API, algorithme) ; **liste exhaustive des références casino** ; comment lancer le projet ou lien du site.

**B. Toyota — « Développez façon TPS » (sécurité, qualité, kaizen).**
- Attendus : repo public ; **fichier d'appel du workflow Toyota strictement conforme** (jamais modifié) ; **`main` protégée** (merge bloqué si le Quality Gate est rouge) ; `SONAR_TOKEN` propre à l'équipe ; empreinte d'identité dans le fichier d'appel ; **≥ 20 commits** sur la nuit ; tests avec rapport de couverture (LCOV/Vitest pour nous).
- Rendu : aucun ; le dépôt est évalué en continu (leaderboard toutes les 15 min). **Le score final est figé sur le dernier scan** : régression ou gate rouge à la fin = malus. Détails réels du barème et de l'usine en §4.

**C. « IA qu'à demander » (IA, interopérabilité, API, MCP).**
- Attendus : un **serveur MCP branché sur le site du sujet national** (pas une démo à part) ; **≥ 3 tools** qui se servent vraiment du site, **dont idéalement un qui agit** ; noms et descriptions clairs (c'est ce que l'IA lit) ; **README** pour brancher un client MCP facilement.
- Bonus : serveur **en ligne (HTTP)** ; **sécurité** (authentification, vérification des entrées, confirmation avant action sensible, protection contre l'injection de prompt) ; usage malin ou drôle inattendu.
- Évalué : intégration au site, utilité des tools, sécurité, **effet « waouh »** de la démo.
- Rendu : lien du dépôt (code + README) ; URL de l'endpoint MCP + identifiants de test ; vidéo ≤ 3 min recommandée.

**D. Litha — « Coffee Loading » (UX/UI, animation web).**
- Obligatoire : fenêtre modale avec une **machine à café aux couleurs de Litha Espresso** ; animation d'**écoulement du café** et de **remplissage progressif d'un verre** ; déclencher/arrêter depuis JavaScript ; **mode indéterminé** et **progression réelle 0→100 %** ; composant JS **autonome, réutilisable, sans framework** ; **paquet npm publié** ; documentation (installation, utilisation, personnalisation) ; **page de démo en ligne** ; responsive, accessible, **`prefers-reduced-motion`**.
- Pour aller plus loin : plusieurs boissons ; couleurs et messages personnalisables ; vapeur, mousse, grains ; messages humoristiques ; son facultatif **désactivé par défaut** ; intégrations React/Vue/Angular ; tests automatisés ; composant léger.
- Rendu : dépôt public, lien npm, lien de démo, README, **vidéo ≤ 60 s** ; tout accessible avant la fin (dépôt de fichiers sur le site de la Nuit à privilégier).

**E. CESI — « To IA or not to BE » (chatbot).**
- Attendus : dans l'application principale, un chatbot **détective** qui soupçonne le visiteur d'être une IA. Partie de **5 à 8 réponses du visiteur**, **conclusion automatique** avec **verdict argumenté**. Ton soupçonneux, taquin, incisif, qui rebondit sur ce qu'on dit, humour au service de l'interrogatoire et qui évolue ; piques sur les réponses, contradictions et situation de jeu ; **respectueux**, sans attaque personnelle ; **le visiteur peut quitter à tout moment**. Le jury testera en répondant lui-même puis avec une IA : il juge la capacité à **enquêter**, à **justifier ses soupçons** et à **reconnaître ses incertitudes**.
- Rendu : URL + indication pour trouver le chatbot ; présentation courte de la **stratégie de détection, du modèle/moteur et de ses limites** ; **deux conversations complètes** (réponses humaines / réponses générées par IA) avec verdicts ; **vidéo ≤ 2 min**.


---

## 2. Le produit : « Mnémosyne — le Musée des souvenirs du futur (2006 → 2046) »

**Nom de travail** : *Mnémosyne* (titanide de la mémoire, mère des Muses, qui ont donné le mot « musée »). Le nom vit dans **une seule constante** (`APP_NAME`) : changeable en un commit si les humains préfèrent autre chose.

**Pitch jury (1 phrase)** : Mnémosyne transforme la visite d'un musée du futur en expérience accessible, personnalisée et ludique : une roue du destin compose votre visite, une croupière IA bluffe pour entraîner votre esprit critique, un physionomiste démasque les IA, un café Litha accompagne les attentes, et n'importe quel assistant IA peut visiter le musée via MCP. Le tout est fabriqué dans une usine logicielle façon Toyota.

**Mécanique narrative centrale.** Les souvenirs du futur s'effacent : chaque œuvre comprise devient un **« souvenir stabilisé »** et rapporte des **jetons de mémoire**. Un **indice de mémoire** (% d'œuvres stabilisées) est visible dans le profil. Une œuvre pas encore visitée est marquée **« souvenir fragile »** (désaturation légère + libellé texte). **Aucune pression temporelle** et le texte reste toujours lisible (accessibilité).

### 2.1 Piliers (chaque défi est tissé dans le musée)

| Pilier | Défi | Ce que vit le visiteur |
|---|---|---|
| **Le Musée** | National | Hall, 6 salles thématiques, cartels d'œuvres (FALC, lecture audio), frise 2006→2046, visites guidées, exposition éphémère, collections insolites, livre d'or |
| **Accessibilité** | National + CGI | Réglages persistants (taille du texte, contraste, lecture facilitée, animations réduites, FALC, audio), navigation clavier complète, alternative 2D à tout |
| **Casino du Temps** | CGI | Jetons de mémoire gagnés en apprenant ; **Roue du Destin** qui compose une visite personnalisée ; **Vrai ou Bluff** contre **Fortuna**, croupière IA qui bluffe ; cartes à collectionner ; jackpot |
| **Argus, le physionomiste** | CESI | Au casino, le physionomiste filtre l'entrée. En 2046, Argus vérifie que les visiteurs ne sont pas des IA (« les IA comptent les cartes »). Interrogatoire de 5 à 8 réponses → verdict argumenté avec probabilité et incertitudes. **Optionnel, jamais bloquant** : réussir donne le statut VIP et des jetons |
| **Café Litha** | Litha | Le loader npm `litha-coffee-loader` sert pour **toutes les attentes réelles** : chargement 3D (progression réelle), réponses IA (indéterminé). La page « Café Litha » sert de démo et de bac à sable |
| **Mnémosyne MCP** | IA qu'à demander | Un assistant IA cherche des œuvres, planifie une visite (lien profond qui ouvre le site avec la visite chargée), joue contre Fortuna, passe l'interrogatoire d'Argus (et se fait démasquer), propose un souvenir au livre d'or (action authentifiée, confirmée, modérée, visible en direct sur le site) |
| **Visite 3D** | National (effet « waouh ») | Musée modélisé dans Blender par script, visité en three.js, œuvres cliquables qui ouvrent le même cartel accessible ; la version 2D reste toujours disponible |
| **Usine Toyota** | Toyota | Transverse : CI, Quality Gate, cadence de commits, andon (§4) |

**Page `/jury`** (lien discret dans le pied de page) : pour chaque défi, où le trouver, comment le tester, liens. Tous les jurys gagnent du temps, donc nous aussi.

### 2.2 Règles éthiques et de contenu
- **Aucun argent réel**, jetons non achetables et sans valeur, aucun dark pattern, **probabilités affichées**, sons coupés par défaut, aucun clignotement de plus de 3 fois par seconde.
- **Œuvres « archives » (2006–2026)** : faits réels, **au moins une source fiable** chacune, vérifiés par un sous-agent fact-checker. **Œuvres « futur » (2027–2046)** : fiction plausible, optimiste, **clairement signalée** comme « souvenir du futur » ; jamais attribuée à une personne réelle vivante ; pas de désinformation médicale ou politique.
- Les **bluffs** de Fortuna sont fictifs, inoffensifs, n'attribuent rien à des personnes réelles et sont toujours démentis à la révélation.
- **Vie privée** : pas de compte, pas de traqueur. L'état du visiteur reste dans son navigateur. Avertissement clair quand du texte est envoyé à un modèle d'IA (Argus, explications).


---

## 9. Livrables par défi (checklists dans `docs/jury/`)

- **Sujet national** : site en ligne ; dépôt public ; LICENSE MIT ; crédits et licences des ressources ; README ; déclaration d'accessibilité ; contenus archives et futur clairement distingués ; page `/jury` ; dépôt sur la plateforme.
- **CGI** : `docs/jury/cgi-casino.md` + **mail à `defiCGI.nuitdelinfo@gmail.com`** : où se trouve la fonctionnalité et comment l'utiliser (parcours pas à pas) ; mécanique casino et valeur apportée (apprentissage, personnalisation, esprit critique, calibration) ; IA (recommandeur par bandit, Elo, LLM fournisseur/modèle, repli mock) ; **liste numérotée des références casino avec leur emplacement** ; lien du site et commande de lancement local.
- **Toyota** : rien à envoyer ; dernier run vert, gate vert, ≥ 20 commits, cadence régulière ; `docs/kaizen.md` (journal de l'usine, un plus pour la lisibilité).
- **MCP** : lien du dépôt + `docs/mcp/README.md` ; URL de l'endpoint + jeton de test ; vidéo ≤ 3 min.
- **Litha** : lien du dépôt, **lien npm**, lien de la démo, README du paquet, **vidéo ≤ 60 s** ; dépôt sur la plateforme.
- **CESI** : URL + comment trouver Argus ; `docs/detective/strategie.md` (stratégie de détection, modèle/moteur, limites) ; **2 procès-verbaux complets** (humain / IA) avec verdicts ; **vidéo ≤ 2 min**.

