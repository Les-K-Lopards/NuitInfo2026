# Actions humaines — suivies par claude-3 (heure de Paris)

État constaté à 21:55 : l'équipe **n'est pas inscrite** au défi Toyota (absente de `Haingue/nuitdelinfo2026/teams/`), le projet SonarCloud `Les-K-Lopards_NuitInfo2026` **n'existe pas**, `main` **n'est pas protégée**.

## URGENT — avant 22:15

| # | Qui | Action | État |
|---|---|---|---|
| 1 | Diya | **SonarCloud** : sonarcloud.io → connexion GitHub → importer l'org `Les-K-Lopards` et le dépôt `NuitInfo2026` → noter la **clé d'organisation** (dans l'URL `sonarcloud.io/organizations/<clé>`) → **désactiver « Automatic Analysis »** (Projet → Administration → Analysis Method) → vérifier que la clé du projet est `Les-K-Lopards_NuitInfo2026` (sinon Administration → Update Key). Puis My Account → Security → générer un token → GitHub : Settings → Secrets and variables → Actions → secret **`SONAR_TOKEN`**. | ⬜ |
| 2 | Diya | **Inscription Toyota** : `https://github.com/Haingue/nuitdelinfo2026/issues/new?template=inscription.yml` — nom d'équipe **en ASCII sans accent ni caractère spécial**, par ex. `Les K-Lopards` ; URL du dépôt ; clé d'org SonarCloud. Attendre le commentaire « ✅ Inscription validée » du bot, puis prévenir Aymeric (claude-3 génère le fichier d'appel). | ⬜ |
| 3 | Diya | Les 10 membres ajoutés au dépôt ou à l'org ; Settings → General → cocher « Allow auto-merge » ; **protection de `main`** dès que `ci.yml` a tourné une fois (PR obligatoire, check requis `verify`, pas de force push ni de suppression, pas de « branche à jour » stricte). | ⬜ |
| 4 | Halil | **Compte d'hébergement** (Vercel recommandé, sinon Render) lié au dépôt (Diya approuve l'application GitHub sur l'org) ; variables d'environnement avec claude-1. | ⬜ |
| 5 | Muhammed | **Clé API LLM compatible OpenAI** (Gemini via Google AI Studio et son endpoint compatible OpenAI, Mistral, Groq, OpenAI…) → variables de l'hébergeur et de l'environnement Murmell (`LLM_PROVIDER`, `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`). **Jamais dans le dépôt.** | ⬜ |
| 6 | Emre | Compte npm prêt (2FA) et **organisation npm gratuite `k-lopards`** créée (paquet `@k-lopards/litha-coffee-loader`, le nom non scopé est déjà pris). | ⬜ |
| 7 | Halil | Mac avec Blender prêt, au cas où le mode headless échoue dans Murmell. | ⬜ |
| 8 | Tous | Vérifier que l'équipe est inscrite aux 5 défis sur nuitdelinfo.com et noter les heures limites exactes de chaque rendu (à reporter ici). | ⬜ |
| 9 | Optionnel | Base Upstash Redis gratuite pour la persistance du livre d'or → variables d'environnement. | ⬜ |

Note : `gh` dans Murmell est déjà authentifié avec le compte de Diya (admin du dépôt) ; le jeton GitHub dédié à claude-3 n'est donc pas nécessaire.

## Pendant la nuit
- Chaque humain surveille la tuile de son agent (permissions, quota, blocages à relayer).
- Revue des hotspots SonarCloud à la demande (Diya ou un autre admin SonarCloud).
- QA manuelle : Nathan (accessibilité et musée, lecteur d'écran), Ferencz (casino), Sacha (Argus, procès-verbal humain), Raphaël (MCP avec de vrais clients), Emre (loader sur plusieurs navigateurs), Muhammed (qualité et sécurité de l'IA, essais d'injection), Halil (performances 3D), Diya (exactitude du contenu), Yanis (docs et liens), Aymeric (intégration finale).
- **Vidéos (05:30–06:45)** : Litha ≤ 60 s (Emre), Argus ≤ 2 min (Sacha), MCP ≤ 3 min (Raphaël).
- **Envois (≤ 07:30)** : mail CGI à `defiCGI.nuitdelinfo@gmail.com` (Ferencz), dépôts sur la plateforme (Aymeric + propriétaires), publication npm finale (Emre).
