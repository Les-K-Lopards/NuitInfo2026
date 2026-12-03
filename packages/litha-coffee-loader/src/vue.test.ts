// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { effectScope, ref } from 'vue';
import type { CoffeeDrink } from './types';
import { useCoffeeLoader } from './vue';

function dialog(): HTMLDialogElement | null | undefined {
  return document.querySelector('[data-litha-coffee-loader]')?.shadowRoot?.querySelector('dialog');
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('useCoffeeLoader (Vue)', () => {
  it('relit des options réactives à chaque ouverture et se détruit avec sa portée', () => {
    const scope = effectScope();
    const drink = ref<CoffeeDrink>('espresso');
    const loader = scope.run(() => useCoffeeLoader(() => ({ drink: drink.value, progress: 30 })));
    loader?.open();
    expect(dialog()?.dataset.drink).toBe('espresso');
    loader?.close();
    drink.value = 'cappuccino';
    loader?.open();
    expect(dialog()?.dataset.drink).toBe('cappuccino');
    scope.stop();
    expect(dialog()).toBeUndefined();
  });

  it('fonctionne hors composant, avec un objet simple ou sans options', async () => {
    const withObject = useCoffeeLoader({ messages: { title: 'Hors portée' } });
    withObject.open();
    expect(dialog()?.querySelector('.lcl__title')?.textContent).toBe('Hors portée');
    withObject.close();
    const bare = useCoffeeLoader();
    await expect(bare.run(() => Promise.resolve('ok'), { openDelay: 1000 })).resolves.toBe('ok');
    expect(dialog()).toBeUndefined();
  });
});
