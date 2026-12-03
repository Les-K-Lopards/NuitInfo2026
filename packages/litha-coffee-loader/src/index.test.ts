// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import * as api from './index';

describe('points d’entrée', () => {
  it('index exporte l’API publique sans déclarer le Web Component', () => {
    expect(Object.keys(api).sort()).toEqual([
      'CoffeeLoader',
      'DEFAULT_MESSAGES',
      'ELEMENT_TAG',
      'LITHA_THEME',
      'clampProgress',
      'defineCoffeeLoaderElement',
      'readContentLength',
      'trackFetchProgress',
    ]);
    expect(customElements.get(api.ELEMENT_TAG)).toBeUndefined();
  });

  it('auto déclare <litha-coffee-loader>', async () => {
    const auto = await import('./auto');
    expect(auto.CoffeeLoader).toBe(api.CoffeeLoader);
    expect(customElements.get(api.ELEMENT_TAG)).toBeDefined();
  });
});
