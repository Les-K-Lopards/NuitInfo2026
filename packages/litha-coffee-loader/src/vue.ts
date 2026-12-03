import { getCurrentScope, onScopeDispose, toValue, type MaybeRefOrGetter } from 'vue';
import { createLoaderController, type CoffeeLoaderControls } from './controller';
import type { CoffeeLoaderOptions } from './types';

export type { CoffeeLoaderControls, RunOptions } from './controller';

/**
 * Composable Vue 3 (point d'entrée `@k-lopards/litha-coffee-loader/vue`). Les options peuvent être
 * un objet, une `ref` ou un getter : elles sont relues à chaque ouverture. La modale est détruite
 * avec la portée (composant démonté ou `effectScope` arrêté).
 *
 * ```ts
 * const loader = useCoffeeLoader(() => ({ drink: drink.value }));
 * await loader.run(() => fetchData(), { openDelay: 400 });
 * ```
 */
export function useCoffeeLoader(options: MaybeRefOrGetter<CoffeeLoaderOptions> = {}): CoffeeLoaderControls {
  const controller = createLoaderController(() => toValue(options));
  if (getCurrentScope()) {
    onScopeDispose(controller.destroy);
  }
  return controller;
}
