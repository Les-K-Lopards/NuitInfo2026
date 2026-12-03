# Vidéo Litha « Coffee Loading » — script de 60 secondes

Livrable du défi Litha (≤ 60 s). Format conseillé : 1920 × 1080, 30 i/s, sous-titres incrustés (la voix est doublée par le texte à l'écran, pour rester compréhensible sans le son). Musique libre de droits à volume bas, ou aucune.

**Avant d'enregistrer** : site de démo ouvert sur `/cafe-litha` en plein écran (zoom navigateur 125 %), pointeur visible, notifications coupées. Prévoir une fenêtre de terminal et un éditeur de code avec le README du paquet.

| Temps | À l'écran | Voix off / sous-titre |
| --- | --- | --- |
| 0:00–0:05 | Page `/cafe-litha` : le titre « Café Litha », puis zoom lent sur l'aperçu de la machine verte Litha Espresso. | « Une attente, c'est un café. Voici le Café Litha. » |
| 0:05–0:15 | Clic sur « Lancer la démo » : la modale s'ouvre, le café coule, le verre se remplit de 0 à 100 %, la vapeur monte, « Votre café est prêt ! », fermeture. | « Une vraie modale : le café coule et le verre se remplit au rythme de la progression réelle. » |
| 0:15–0:22 | Cocher « Mode indéterminé », relancer : les messages défilent (« Mouture des grains… »). | « Durée inconnue ? Mode indéterminé, avec des messages qui défilent. » |
| 0:22–0:30 | Dans le bac à sable : changer la boisson (cappuccino avec mousse, puis latte), une couleur, le titre. Le code à copier se met à jour à droite. | « Boissons, couleurs, textes : tout se règle, et le code se met à jour en direct. » |
| 0:30–0:38 | Clavier seul : Tab jusqu'à « Lancer la démo », Entrée, focus sur « Annuler », Échap ferme, le focus revient sur le bouton. Cocher « Aperçu mouvement réduit » : le verre se remplit par paliers, sans animation. | « Accessible : focus piégé puis rendu, Échap, lecteur d'écran, et mouvement réduit respecté. » |
| 0:38–0:46 | Le musée : ouvrir la visite 3D, le loader montre le vrai téléchargement des salles ; puis une question à Argus ou à Fortuna, avec le loader thématisé. | « Dans le musée, il sert à toutes les vraies attentes : la 3D, les réponses de l'IA. » |
| 0:46–0:55 | Terminal : `npm install @k-lopards/litha-coffee-loader`, puis l'éditeur avec 4 lignes : `new CoffeeLoader()`, `open()`, `setProgress(42)`, `complete()`. Encart : « 0 dépendance · 7 ko gzip · Web Component · React · Vue ». | « Un paquet npm autonome, sans framework, sept kilo-octets. Quatre lignes suffisent. » |
| 0:55–1:00 | Retour sur la machine qui sert le dernier café ; texte final : lien npm et adresse de la démo, logo des K-Lopards. | « Litha Coffee Loader, par les K-Lopards. Bonne pause ! » |

## Prises de vue à préparer

1. **Démo déterminée** : bouton « Lancer la démo » avec les réglages par défaut (espresso, refermable).
2. **Indéterminé** : case « Mode indéterminé » cochée.
3. **Bac à sable** : cappuccino → latte, couleur de carrosserie changée puis « Réinitialiser ».
4. **Clavier et mouvement réduit** : enregistrer avec le surlignage des touches activé (par exemple « Afficher les frappes » d'OBS).
5. **Musée** : visite 3D (chargement réel) et une attente IA (Argus ou casino).
6. **Code** : terminal et éditeur, police large (≥ 20 px).

## Vérifications avant dépôt

- Durée ≤ 60 s, sous-titres lisibles, pas de flash (rien ne clignote plus de 3 fois par seconde).
- Le lien npm et l'URL de la démo à l'écran sont les vrais liens publiés.
- Fichier exporté hors du dépôt (pas de vidéo sur le disque partagé) puis déposé sur la plateforme de la Nuit.
