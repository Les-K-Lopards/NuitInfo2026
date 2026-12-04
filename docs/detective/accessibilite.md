# Accessibilité d'Argus (WCAG 2.2 AA)

Ce qui est en place et testé (`apps/web/src/features/detective/**`, tests vitest-axe sans violation ; claude-1 a aussi relevé 0 violation axe sur le site en ligne).

| Critère | Mise en œuvre |
|---|---|
| Clavier | Tout est accessible au clavier ; le champ de réponse reçoit le focus à chaque nouvelle question, le titre du verdict à la fin. |
| Annonces | Les répliques d'Argus et le verdict passent par une région `aria-live` ; la jauge de soupçon est un `<meter>` étiqueté. |
| Aucune limite de temps | Pas de minuteur côté visiteur ; le seul délai (20 s) est celui de l'API, avec repli local automatique. |
| Sortie à tout moment | Bouton « Quitter l'interrogatoire » toujours visible, y compris pendant l'attente. |
| Aide technique | Case « aide technique » (dictée, lecteur d'écran) : les indices de frappe sont neutralisés, un verdict « Indécis » reste possible plutôt qu'une accusation injuste. |
| Mouvement | Aucune animation essentielle ; `prefers-reduced-motion` respecté, le loader Litha propose sa version sans animation. |
| Contrastes et zoom | Couleurs issues des design tokens (AA) ; mise en page fluide jusqu'à 200 %. |
| Confidentialité | Aucune touche enregistrée : seulement des compteurs (délais, retours arrière, collages). |

Reste à faire à la main (non automatisable) : un passage au lecteur d'écran réel (NVDA ou VoiceOver) sur le site déployé.
