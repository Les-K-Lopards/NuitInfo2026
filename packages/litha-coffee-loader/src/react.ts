import { useEffect, useRef, useState } from 'react';
import { createLoaderController, type CoffeeLoaderControls } from './controller';
import type { CoffeeLoaderOptions } from './types';

export type { CoffeeLoaderControls, RunOptions } from './controller';

/**
 * Loader café Litha piloté depuis React (point d'entrée `@k-lopards/litha-coffee-loader/react`).
 * La modale n'est créée qu'au premier `open()` et détruite au démontage ; les options suivent le dernier rendu.
 *
 * ```tsx
 * const loader = useCoffeeLoader({ messages: { title: 'Chargement' } });
 * const data = await loader.run(() => fetchData(), { openDelay: 400 });
 * ```
 */
export function useCoffeeLoader(options: CoffeeLoaderOptions = {}): CoffeeLoaderControls {
  const optionsRef = useRef(options);
  const [controller] = useState(() => createLoaderController(() => optionsRef.current));

  useEffect(() => {
    optionsRef.current = options;
  });

  useEffect(() => controller.destroy, [controller]);

  return controller;
}
