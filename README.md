# Mnémosyne — Le Musée des souvenirs du futur (2006 → 2046)

> Projet réalisé dans le cadre de la **Nuit de l'Info 2026** par l'équipe **Les K-Lopards**.

Mnémosyne est un musée interactif en ligne qui relie deux époques :
- **Archive (2006–2026)** : faits réels documentés et sourcés.
- **Futur (2027–2046)** : fictions optimistes clairement signalées.

## Liens du projet
- **Site déployé** : *(à compléter)*
- **Dépôt GitHub** : `Les-K-Lopards/NuitInfo2026`
- **Serveur MCP** : `/mcp` *(à compléter)*

## Carte « Défi → Où le trouver »

| Défi | Description | Où le trouver dans le projet |
| :--- | :--- | :--- |
| **CGI — Casino & Accessibilité** | Salon Fortuna (roue, jetons gratuits, probabilités affichées) & conformité WCAG 2.2 AA | `/casino`, `docs/accessibilite.md`, `packages/content/data/copy/fortuna.json` |
| **Toyota — TPS** | Amélioration continue (Kaizen) et flux de production | `docs/kaizen.md`, `orchestration/JOURNAL.md` |
| **Serveur MCP** | Exposition des données et outils du musée via Model Context Protocol | `/mcp` (Hono + `@modelcontextprotocol/server`) |
| **Litha — Loader npm** | Composant de chargement accessible et thématisé | `packages/content/data/copy/loader.json` |
| **CESI — Chatbot détective** | Argus, détective des archives temporelles | `/detective`, `packages/content/data/copy/argus.json` |

## Lancer en local

```bash
npm ci
npm run dev
```

### Tests et qualité
```bash
npx vitest run
npx eslint .
```

## Architecture

```mermaid
flowchart LR
    User["Visiteur / Jury"] --> Web["App React 19 + Vite (3D Three.js / 2D accessible)"]
    Web --> API["API Hono (/api/*)"]
    AI["Client IA"] --> MCP["Serveur MCP (/mcp)"]
    API --> Core["packages/core (logique pure + zod)"]
    MCP --> Core
    Core --> Content["packages/content (JSON 2006–2046)"]
```

## Licences et crédits
- Code sous licence libre *(à préciser)*.
- Polices et ressources graphiques libres de droit, bundlées localement (`@fontsource`).
- Sources des archives 2006–2026 citées directement dans les fiches d'artefacts.

## Équipe — Les K-Lopards
- **Chef d'orchestre** : Aymeric (`claude-3`)
- **Suppléant** : Halil (`claude-1`)
- **Livrables, rédaction & QA** : Yanis Salmane (`antigravity-2`)
- *(Autres membres à compléter)*
