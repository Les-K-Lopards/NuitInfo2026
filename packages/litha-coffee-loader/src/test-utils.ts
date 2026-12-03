import { vi } from 'vitest';
import { CoffeeLoader } from './coffee-loader';
import type { CoffeeLoaderOptions } from './types';

type DialogProto = HTMLDialogElement & { showModal?: () => void; close?: () => void };

/**
 * jsdom n'implémente pas `showModal()` ni `close()` : on simule le comportement natif
 * (attribut `open`, événement `close`) pour tester le chemin des navigateurs modernes.
 */
export function installDialogPolyfill(): () => void {
  const proto = HTMLDialogElement.prototype as DialogProto;
  proto.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  proto.close = function close(this: HTMLDialogElement) {
    if (this.hasAttribute('open')) {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    }
  };
  return () => {
    Reflect.deleteProperty(proto, 'showModal');
    Reflect.deleteProperty(proto, 'close');
  };
}

/** Remplace `matchMedia` ; renvoie de quoi déclencher un changement de préférence. */
export function mockReducedMotion(initial: boolean): { set(matches: boolean): void } {
  const listeners = new Set<() => void>();
  const query = {
    matches: initial,
    addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
  };
  vi.stubGlobal('matchMedia', () => query);
  return {
    set(matches: boolean) {
      query.matches = matches;
      for (const listener of listeners) {
        listener();
      }
    },
  };
}

/** Accès au DOM interne (shadow root ouvert) d'un loader. */
export function parts(loader: CoffeeLoader) {
  const host = document.querySelector<HTMLElement>('[data-litha-coffee-loader]');
  const root = host?.shadowRoot;
  const pick = <T extends Element>(selector: string): T => {
    const found = root?.querySelector<T>(selector);
    if (!found) {
      throw new Error(`Élément introuvable : ${selector}`);
    }
    return found;
  };
  return {
    loader,
    host,
    root,
    dialog: () => pick<HTMLDialogElement>('dialog'),
    bar: () => pick<HTMLElement>('[role="progressbar"]'),
    live: () => pick<HTMLElement>('[role="status"]'),
    message: () => pick<HTMLElement>('.lcl__message'),
    percent: () => pick<HTMLElement>('.lcl__percent'),
    title: () => pick<HTMLElement>('.lcl__title'),
    cancel: () => pick<HTMLButtonElement>('.lcl__cancel'),
    card: () => pick<HTMLElement>('.lcl__card'),
    liquid: () => pick<SVGElement>('.lcl-liquid'),
  };
}

/** Crée et ouvre un loader (fonctionne aussi sans polyfill : chemin de repli). */
export function openLoader(options: CoffeeLoaderOptions = {}) {
  const loader = new CoffeeLoader(options).open();
  return parts(loader);
}
