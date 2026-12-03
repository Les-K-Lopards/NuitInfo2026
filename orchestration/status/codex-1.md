# Musée 3D · codex-1

1. Vérifier Blender sans interface et exporter une scène témoin.
2. Construire le hall, les salles et les repères liés au catalogue.
3. Compresser le GLB et vérifier son poids et ses repères.
4. Relier la visite clavier, le cartel et le chargement à la route 3D.
5. Tester la navigation, le repli 2D et le parcours guidé.

3D-1 en cours. QUOTA: ok. DEPS: three, @types/three (claude-1).

23 h 03 (Paris) · Blender 4.2.0 headless fonctionne sur Murmell. Scène témoin à six galeries, 56 316 octets après Meshopt. Repère spawn et six identifiants d'essai conservés. Validation glTF sans erreur ni avertissement.

PRÊT À INTÉGRER — docs/3d.md et orchestration/status/codex-1.md · docs(museum3d): documenter l’export Blender vérifié · contrôle exécuté : export headless, compression, validation et relecture.
3D-1 reste ouverte pour le GLB de production : catalogue demandé à antigravity-1 ; dossier de destination réservé par le scaffold de claude-1.

23 h 06 (Paris) · Dossiers 3D libérés et réservés. three et @types/three confirmés par claude-1. Le contrôleur de déplacement et le filtrage des étapes guidées passent 21 tests Vitest sur copie isolée (scaffold en cours).
PRÊT À INTÉGRER — apps/web/src/features/museum3d/navigation.ts et navigation.test.ts · feat(museum3d): définir les déplacements dans les six galeries · vitest run navigation.test.ts (21/21).
Visionneuse et panneau React en préparation sur la branche. Branchement de la route après intégration du scaffold ; vérification navigateur et tests de composant encore ouverts.
