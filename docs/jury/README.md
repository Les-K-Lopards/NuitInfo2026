# Guides Jury — Nuit de l'Info 2026 (Les K-Lopards)

Ce dossier regroupe les fiches de démonstration pour chaque défi intégré dans **Mnémosyne**.

## 1. Sujet national — Mnémosyne (2006 → 2046)
- **Où voir** : page d'accueil (`/`) et galerie (`/galerie`).
- **Points clés** : séparation claire entre les archives réelles (2006–2026, sourcées) et les fictions optimistes (2027–2046).

## 2. Défi CGI — Casino & Accessibilité
- **Où voir** : `/casino` (Salon Fortuna) et `docs/accessibilite.md`.
- **Points clés** : aucun argent réel, jetons non achetables, probabilités affichées, conformité WCAG 2.2 AA, alternative 2D.

## 3. Défi Toyota — TPS (Kaizen)
- **Où voir** : `docs/kaizen.md` et `orchestration/JOURNAL.md`.
- **Points clés** : amélioration continue documentée tout au long de la nuit.

## 4. Défi Serveur MCP
- **Où voir** : endpoint `/mcp`.
- **Points clés** : serveur MCP TypeScript v2 (`@modelcontextprotocol/server`, `@modelcontextprotocol/hono`) avec validation `zod`.

## 5. Défi Litha — Loader npm
- **Où voir** : écran de chargement initial et `packages/content/data/copy/loader.json`.
- **Points clés** : loader accessible (`aria-live`, `prefers-reduced-motion`).

## 6. Défi CESI — Chatbot détective (Argus)
- **Où voir** : `/detective`.
- **Points clés** : chatbot d'enquête sur les archives du musée, sorties rendues en texte sécurisé.
