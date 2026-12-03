import { useSyncExternalStore } from 'react';

/**
 * Mouvement réduit : le réglage du site (`data-motion` posé sur <html> par le store d'accessibilité)
 * prime ; sinon la préférence du système.
 */
export function prefersReducedMotion(): boolean {
  const setting = document.documentElement.dataset.motion;
  if (setting === 'reduce' || setting === 'full') {
    return setting === 'reduce';
  }
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
  const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  media?.addEventListener('change', onChange);
  return () => {
    observer.disconnect();
    media?.removeEventListener('change', onChange);
  };
}

export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, prefersReducedMotion, () => false);
}
