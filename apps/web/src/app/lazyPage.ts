import type { ComponentType } from 'react';

/** Charge une page à la demande (route `lazy` de React Router). */
export function lazyPage(load: () => Promise<{ default: ComponentType }>) {
  return async () => ({ Component: (await load()).default });
}
