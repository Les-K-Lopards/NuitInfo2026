// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { defineCoffeeLoaderElement, ELEMENT_TAG, type LithaCoffeeLoaderElement } from './element';
import { installDialogPolyfill } from './test-utils';

function mount(attributes: Readonly<Record<string, string>> = {}): LithaCoffeeLoaderElement {
  const element = document.createElement(ELEMENT_TAG);
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value);
  }
  document.body.append(element);
  return element;
}

function dialogOf(element: LithaCoffeeLoaderElement): HTMLDialogElement {
  const dialog = element.querySelector('[data-litha-coffee-loader]')?.shadowRoot?.querySelector('dialog');
  if (!dialog) {
    throw new Error('dialog absent');
  }
  return dialog;
}

beforeAll(() => {
  installDialogPolyfill();
  defineCoffeeLoaderElement();
});

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
});

describe('defineCoffeeLoaderElement', () => {
  it('renvoie le constructeur déjà enregistré', () => {
    expect(defineCoffeeLoaderElement()).toBe(customElements.get(ELEMENT_TAG));
  });

  it('accepte un autre nom de balise', () => {
    const constructor = defineCoffeeLoaderElement('mon-cafe');
    expect(customElements.get('mon-cafe')).toBe(constructor);
  });

  it('ne fait rien sans registre de Custom Elements', () => {
    vi.stubGlobal('customElements', undefined);
    expect(defineCoffeeLoaderElement('autre-cafe')).toBeUndefined();
    vi.unstubAllGlobals();
  });
});

describe('<litha-coffee-loader>', () => {
  it('s’ouvre à la connexion avec les attributs initiaux', () => {
    const element = mount({
      open: '',
      progress: '25',
      heading: 'Chargement 3D',
      message: 'Les salles arrivent',
      drink: 'latte',
      dismissible: '',
      sound: '',
      'reduced-motion': '',
    });
    const dialog = dialogOf(element);
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(dialog.dataset.drink).toBe('latte');
    expect(dialog.dataset.motion).toBe('reduced');
    expect(element.loader.progress).toBe(25);
    const root = dialog.getRootNode() as ShadowRoot;
    expect(root.querySelector('.lcl__title')?.textContent).toBe('Chargement 3D');
    expect(root.querySelector('.lcl__message')?.textContent).toBe('Les salles arrivent');
    expect(root.querySelector<HTMLButtonElement>('.lcl__cancel')?.hidden).toBe(false);
  });

  it('reflète les attributs modifiés après connexion', () => {
    const element = mount();
    element.open();
    expect(element.loader.isOpen).toBe(true);
    element.setProgress(60);
    expect(element.getAttribute('progress')).toBe('60');
    expect(element.loader.progress).toBe(60);
    element.progress = null;
    expect(element.loader.progress).toBeNull();
    element.setAttribute('progress', 'pas un nombre');
    expect(element.progress).toBeNull();
    element.setAttribute('heading', 'Titre');
    element.removeAttribute('heading');
    element.setAttribute('message', 'Patience');
    element.setAttribute('drink', 'inconnue');
    expect(dialogOf(element).dataset.drink).toBe('espresso');
    element.setAttribute('dismissible', '');
    element.setAttribute('sound', '');
    element.setAttribute('reduced-motion', 'never');
    expect(element.loader.reducedMotion).toBe(false);
    element.setAttribute('reduced-motion', 'always');
    expect(element.loader.reducedMotion).toBe(true);
    element.close();
    expect(element.loader.isOpen).toBe(false);
  });

  it('relaie les événements préfixés et retire open à la fermeture', async () => {
    vi.useFakeTimers();
    const element = mount({ open: '' });
    const seen: string[] = [];
    for (const type of ['litha-progress', 'litha-complete', 'litha-close']) {
      document.body.addEventListener(type, () => seen.push(type));
    }
    const done = element.complete();
    vi.runAllTimers();
    await done;
    expect(seen).toEqual(['litha-progress', 'litha-complete', 'litha-close']);
    expect(element.hasAttribute('open')).toBe(false);
  });

  it('ignore les attributs tant qu’il est déconnecté et se détruit au retrait', () => {
    const element = document.createElement(ELEMENT_TAG);
    element.setAttribute('open', '');
    expect(element.querySelector('[data-litha-coffee-loader]')).toBeNull();
    document.body.append(element);
    const first = element.loader;
    expect(first.isOpen).toBe(true);
    element.remove();
    expect(first.isOpen).toBe(false);
    document.body.append(element);
    expect(element.loader).not.toBe(first);
  });
});
