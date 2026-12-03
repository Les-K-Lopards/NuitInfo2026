import type { CoffeeLoaderOptions } from '@k-lopards/litha-coffee-loader';
import { useCoffeeLoader as useLithaCoffeeLoader, type CoffeeLoaderControls } from '@k-lopards/litha-coffee-loader/react';
import { getCopy } from '@mnemosyne/content';
import { useA11yStore } from '../a11y/store';
import { loaderMessages, type LoaderContext } from './messages';

export type { CoffeeLoaderControls, RunOptions } from '@k-lopards/litha-coffee-loader/react';

export interface UseCoffeeLoaderOptions extends CoffeeLoaderOptions {
  /** Messages thématisés (aile du musée, casino, Argus…). Par défaut `default`. */
  context?: LoaderContext;
}

/**
 * Loader café Litha du musée : le hook React du paquet, avec les messages du contexte
 * (pack `loader` de @mnemosyne/content) et le réglage « mouvement réduit » du musée,
 * qui prime sauf choix explicite de l'appelant.
 */
export function useCoffeeLoader({
  context = 'default',
  messages,
  reducedMotion,
  ...options
}: UseCoffeeLoaderOptions = {}): CoffeeLoaderControls {
  const siteReducedMotion = useA11yStore((state) => state.reducedMotion);
  return useLithaCoffeeLoader({
    ...options,
    messages: { ...loaderMessages(context, getCopy('loader')), ...messages },
    reducedMotion: reducedMotion ?? (siteReducedMotion ? 'always' : 'auto'),
  });
}
