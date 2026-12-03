import { useEffect } from 'react';

/** Nom du site : changeable en un seul endroit. */
export const APP_NAME = 'Mnémosyne';
export const APP_TAGLINE = 'le Musée des souvenirs du futur';

/** « Titre de page · Mnémosyne », ou le nom complet du site pour l'accueil. */
export function formatDocumentTitle(pageTitle?: string): string {
  const title = pageTitle?.trim();
  return title ? `${title} · ${APP_NAME}` : `${APP_NAME}, ${APP_TAGLINE}`;
}

/** Met à jour le titre de l'onglet (critère WCAG 2.4.2 : chaque page a un titre qui la décrit). */
export function usePageTitle(pageTitle?: string): void {
  useEffect(() => {
    document.title = formatDocumentTitle(pageTitle);
  }, [pageTitle]);
}
