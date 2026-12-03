// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { CoffeeLoader } from './coffee-loader';
import { installDialogPolyfill } from './test-utils';

describe('accessibilité (axe)', () => {
  const uninstall = installDialogPolyfill();
  let loader: CoffeeLoader | null = null;

  afterEach(() => {
    loader?.destroy();
    document.body.replaceChildren();
  });

  it.each([
    ['déterminé et refermable', { progress: 40, dismissible: true }],
    ['indéterminé', {}],
  ])('aucune violation en mode %s', async (_label, options) => {
    loader = new CoffeeLoader(options).open();
    const host = document.querySelector('[data-litha-coffee-loader]');
    const dialog = host?.shadowRoot?.querySelector('dialog');
    expect(dialog).toBeTruthy();
    // jsdom ne calcule pas les couleurs : les contrastes sont vérifiés à part (couleurs Litha, ratio ≥ 4,5).
    const results = await axe(document.body, { rules: { 'color-contrast': { enabled: false } } });
    expect(results.violations).toEqual([]);
  });

  it('retire le polyfill', () => {
    uninstall();
    expect(typeof HTMLDialogElement.prototype.showModal).toBe('undefined');
  });
});
