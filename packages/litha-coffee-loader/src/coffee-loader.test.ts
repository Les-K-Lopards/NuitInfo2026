// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clampProgress, CoffeeLoader } from './coffee-loader';
import { DEFAULT_MESSAGES } from './defaults';
import { installDialogPolyfill, mockReducedMotion, openLoader, parts } from './test-utils';

const loaders: CoffeeLoader[] = [];

function track(view: ReturnType<typeof openLoader>) {
  loaders.push(view.loader);
  return view;
}

afterEach(() => {
  for (const loader of loaders.splice(0)) {
    loader.destroy();
  }
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

describe('clampProgress', () => {
  it.each([
    [-5, 0],
    [0, 0],
    [42.5, 42.5],
    [100, 100],
    [180, 100],
    [Number.NaN, 0],
  ])('ramène %s à %s', (input, expected) => {
    expect(clampProgress(input)).toBe(expected);
  });
});

describe('CoffeeLoader — navigateur avec <dialog> natif', () => {
  let uninstall: () => void;

  beforeEach(() => {
    uninstall = installDialogPolyfill();
  });

  afterEach(() => uninstall());

  it('ouvre une modale nommée par son titre, focalisée et sans repli', () => {
    const view = track(openLoader({ messages: { title: 'Chargement du musée' } }));
    const dialog = view.dialog();
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(dialog.hasAttribute('data-fallback')).toBe(false);
    expect(view.title().textContent).toBe('Chargement du musée');
    expect(dialog.getAttribute('aria-labelledby')).toBe(view.title().id);
    expect(view.root?.activeElement).toBe(view.card());
    expect(view.loader.isOpen).toBe(true);
  });

  it('ne rouvre pas une modale déjà ouverte', () => {
    const view = track(openLoader());
    const onOpen = vi.fn();
    view.loader.on('open', onOpen);
    view.loader.open();
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('expose un progressbar déterminé avec valeur et texte', () => {
    const view = track(openLoader({ progress: 10 }));
    view.loader.setProgress(42.4);
    const bar = view.bar();
    expect(bar.getAttribute('aria-valuemin')).toBe('0');
    expect(bar.getAttribute('aria-valuemax')).toBe('100');
    expect(bar.getAttribute('aria-valuenow')).toBe('42');
    expect(bar.getAttribute('aria-valuetext')).toBe('42 %');
    expect(view.percent().textContent).toBe('42 %');
    expect(view.dialog().dataset.mode).toBe('determinate');
    expect(view.liquid().style.transform).toBe('translateY(-18.74px)');
  });

  it("n'a pas d'aria-valuenow en mode indéterminé", () => {
    const view = track(openLoader({ progress: 30 }));
    view.loader.setIndeterminate();
    const bar = view.bar();
    expect(bar.hasAttribute('aria-valuenow')).toBe(false);
    expect(bar.getAttribute('aria-valuetext')).toBe(DEFAULT_MESSAGES.indeterminate);
    expect(view.dialog().dataset.mode).toBe('indeterminate');
    expect(view.percent().textContent).toBe('');
    expect(view.loader.progress).toBeNull();
  });

  it('choisit le message d’étape selon la progression', () => {
    const view = track(openLoader({ progress: 0 }));
    expect(view.message().textContent).toBe(DEFAULT_MESSAGES.steps[0]);
    view.loader.setProgress(60);
    expect(view.message().textContent).toBe(DEFAULT_MESSAGES.steps[2]);
    view.loader.setProgress(100);
    expect(view.message().textContent).toBe(DEFAULT_MESSAGES.steps[3]);
  });

  it('fait tourner les messages en mode indéterminé puis s’arrête en déterminé', () => {
    vi.useFakeTimers();
    const view = track(openLoader({ messageInterval: 1000 }));
    expect(view.message().textContent).toBe(DEFAULT_MESSAGES.steps[0]);
    vi.advanceTimersByTime(1000);
    expect(view.message().textContent).toBe(DEFAULT_MESSAGES.steps[1]);
    view.loader.setProgress(0);
    vi.advanceTimersByTime(5000);
    expect(view.message().textContent).toBe(DEFAULT_MESSAGES.steps[0]);
  });

  it('affiche un message personnalisé puis revient aux étapes', () => {
    const view = track(openLoader({ progress: 50 }));
    view.loader.setMessage('Le croupier mélange les cartes…');
    expect(view.message().textContent).toBe('Le croupier mélange les cartes…');
    view.loader.setMessage(null);
    expect(view.message().textContent).toBe(DEFAULT_MESSAGES.steps[2]);
  });

  it('gère des messages sans étapes', () => {
    const view = track(openLoader({ messages: { steps: [] } }));
    expect(view.message().textContent).toBe('');
    view.loader.setMessages({ title: 'Nouveau titre', steps: ['Une seule étape'] });
    expect(view.title().textContent).toBe('Nouveau titre');
    expect(view.message().textContent).toBe('Une seule étape');
  });

  it('annonce les paliers de progression, en limitant la fréquence', () => {
    vi.useFakeTimers();
    const view = track(openLoader({ progress: 0, announceInterval: 1000 }));
    expect(view.live().textContent).toBe(DEFAULT_MESSAGES.title);
    view.loader.setProgress(5);
    view.loader.setProgress(30);
    expect(view.live().textContent).toBe(DEFAULT_MESSAGES.title);
    vi.advanceTimersByTime(1000);
    expect(view.live().textContent).toBe(`30 % — ${DEFAULT_MESSAGES.steps[1]}`);
    view.loader.setProgress(40);
    vi.advanceTimersByTime(1000);
    expect(view.live().textContent).toBe(`30 % — ${DEFAULT_MESSAGES.steps[1]}`);
  });

  it('émet progress à chaque setProgress', () => {
    const view = track(openLoader());
    const onProgress = vi.fn();
    view.loader.on('progress', (event) => onProgress(event.detail.value));
    view.loader.setProgress(150);
    expect(onProgress).toHaveBeenCalledWith(100);
  });

  it('complete() affiche « Votre café est prêt ! » puis ferme et résout la promesse', async () => {
    vi.useFakeTimers();
    const view = track(openLoader({ progress: 70, completeDelay: 500 }));
    const events: string[] = [];
    for (const type of ['complete', 'close'] as const) {
      view.loader.on(type, () => events.push(type));
    }
    const done = view.loader.complete();
    expect(view.loader.complete()).toBe(done);
    expect(view.message().textContent).toBe(DEFAULT_MESSAGES.done);
    expect(view.live().textContent).toBe(DEFAULT_MESSAGES.done);
    expect(view.dialog().dataset.state).toBe('done');
    expect(view.bar().getAttribute('aria-valuenow')).toBe('100');
    vi.advanceTimersByTime(500);
    await done;
    expect(events).toEqual(['complete', 'close']);
    expect(view.loader.isOpen).toBe(false);
    expect(view.host?.isConnected).toBe(false);
  });

  it('complete() sur un loader fermé ne fait rien', async () => {
    const loader = new CoffeeLoader();
    loaders.push(loader);
    await expect(loader.complete()).resolves.toBeUndefined();
  });

  it('restaure le focus à la fermeture', () => {
    const trigger = document.createElement('button');
    document.body.append(trigger);
    trigger.focus();
    const view = track(openLoader());
    expect(document.activeElement).not.toBe(trigger);
    const onClose = vi.fn();
    view.loader.on('close', (event) => onClose(event.detail.reason));
    view.loader.close();
    expect(document.activeElement).toBe(trigger);
    expect(onClose).toHaveBeenCalledWith('api');
    view.loader.close();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("ignore Échap quand la modale n'est pas refermable", () => {
    const view = track(openLoader());
    const escape = new Event('cancel', { cancelable: true });
    view.dialog().dispatchEvent(escape);
    expect(escape.defaultPrevented).toBe(true);
    expect(view.loader.isOpen).toBe(true);
    expect(view.cancel().hidden).toBe(true);
  });

  it.each([
    ['Échap (cancel natif)', (dialog: HTMLDialogElement) => dialog.dispatchEvent(new Event('cancel', { cancelable: true }))],
    ['Échap (clavier)', (dialog: HTMLDialogElement) => dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))],
    ['fermeture forcée par le navigateur', (dialog: HTMLDialogElement) => dialog.close()],
  ])('annule par %s quand dismissible', (_label, act) => {
    const view = track(openLoader({ dismissible: true }));
    expect(view.root?.activeElement).toBe(view.cancel());
    const reasons: string[] = [];
    view.loader.on('cancel', () => reasons.push('cancel'));
    view.loader.on('close', (event) => reasons.push(event.detail.reason));
    act(view.dialog());
    expect(reasons).toEqual(['cancel', 'cancel']);
    expect(view.loader.isOpen).toBe(false);
  });

  it('annule avec le bouton « Annuler » et ignore les autres touches', () => {
    const view = track(openLoader({ dismissible: true, messages: { cancel: 'Laisser tomber' } }));
    view.dialog().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(view.loader.isOpen).toBe(true);
    const button = view.cancel();
    expect(button.hidden).toBe(false);
    expect(button.textContent).toBe('Laisser tomber');
    button.click();
    expect(view.loader.isOpen).toBe(false);
  });

  it('applique et retire les couleurs du thème', () => {
    const view = track(openLoader({ theme: { primary: '#123456' } }));
    expect(view.host?.style.getPropertyValue('--lcl-primary')).toBe('#123456');
    view.loader.setTheme({ primary: null, coffee: 'rebeccapurple' });
    expect(view.host?.style.getPropertyValue('--lcl-primary')).toBe('');
    expect(view.host?.style.getPropertyValue('--lcl-coffee')).toBe('rebeccapurple');
  });

  it.each([
    ['espresso', 50, '22.1'],
    ['lungo', 50, '28.9'],
    ['cappuccino', 50, '27.2'],
    ['latte', 50, '30.6'],
  ] as const)('remplit le verre selon la boisson (%s)', (drink, value, level) => {
    const view = track(openLoader({ progress: value }));
    view.loader.setDrink(drink);
    expect(view.dialog().dataset.drink).toBe(drink);
    expect(view.liquid().style.transform).toBe(`translateY(-${level}px)`);
  });

  it('marque le verre vide pour masquer la mousse', () => {
    const view = track(openLoader({ progress: 0, drink: 'cappuccino' }));
    expect(view.dialog().hasAttribute('data-empty')).toBe(true);
    view.loader.setProgress(1);
    expect(view.dialog().hasAttribute('data-empty')).toBe(false);
  });

  it('se monte dans le conteneur fourni et se détruit proprement', () => {
    const container = document.createElement('section');
    document.body.append(container);
    const loader = new CoffeeLoader({ container }).open();
    expect(container.querySelector('[data-litha-coffee-loader]')).not.toBeNull();
    loader.destroy();
    loader.destroy();
    expect(container.childElementCount).toBe(0);
    expect(() => loader.open()).toThrow(/détruit/);
  });

  it('peut être rouvert après fermeture', () => {
    const view = track(openLoader());
    view.loader.close();
    view.loader.open();
    expect(parts(view.loader).dialog().hasAttribute('open')).toBe(true);
  });
});

describe('CoffeeLoader — repli sans showModal', () => {
  it('ouvre en position fixe avec aria-modal puis nettoie à la fermeture', () => {
    const view = track(openLoader());
    const dialog = view.dialog();
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.hasAttribute('data-fallback')).toBe(true);
    view.loader.close();
    expect(dialog.hasAttribute('open')).toBe(false);
    expect(dialog.hasAttribute('aria-modal')).toBe(false);
  });
});

describe('CoffeeLoader — mouvement réduit', () => {
  it('suit la préférence système et ses changements', () => {
    const preference = mockReducedMotion(true);
    const view = track(openLoader({ progress: 60 }));
    expect(view.loader.reducedMotion).toBe(true);
    expect(view.dialog().dataset.motion).toBe('reduced');
    expect(view.liquid().style.transform).toBe('translateY(-22.1px)');
    preference.set(false);
    expect(view.dialog().dataset.motion).toBe('full');
    expect(view.liquid().style.transform).toBe('translateY(-26.52px)');
  });

  it('affiche un niveau statique en mode indéterminé', () => {
    const view = track(openLoader({ reducedMotion: 'always' }));
    expect(view.liquid().style.transform).toBe('translateY(-22.1px)');
    view.loader.setReducedMotion('never');
    expect(view.loader.reducedMotion).toBe(false);
    expect(view.liquid().style.transform).toBe('');
  });

  it("vaut false en auto quand matchMedia n'existe pas", () => {
    const view = track(openLoader());
    expect(view.loader.reducedMotion).toBe(false);
  });
});

describe('CoffeeLoader — réutilisation', () => {
  it('garde un message posé avant open() et repart de la progression initiale après complete()', async () => {
    vi.useFakeTimers();
    const uninstall = installDialogPolyfill();
    const loader = new CoffeeLoader({ progress: 0, completeDelay: 10 });
    loaders.push(loader);
    loader.setMessage('Chargement des salles');
    loader.open();
    const view = parts(loader);
    expect(view.message().textContent).toBe('Chargement des salles');
    const done = loader.complete();
    vi.advanceTimersByTime(10);
    await done;
    loader.setMessage(null).open();
    expect(loader.progress).toBe(0);
    expect(parts(loader).dialog().hasAttribute('data-state')).toBe(false);
    expect(parts(loader).message().textContent).toBe(DEFAULT_MESSAGES.steps[0]);
    uninstall();
  });
});

describe('CoffeeLoader — cas limites', () => {
  it("n'annonce rien tant que la modale est fermée", () => {
    const loader = new CoffeeLoader();
    loaders.push(loader);
    loader.setProgress(50).setMessage('Hors écran');
    loader.open();
    expect(parts(loader).live().textContent).toBe(DEFAULT_MESSAGES.title);
  });

  it('rend le focus à un élément situé dans un autre shadow DOM', () => {
    const widget = document.createElement('div');
    document.body.append(widget);
    const inner = document.createElement('button');
    widget.attachShadow({ mode: 'open' }).append(inner);
    inner.focus();
    const loader = new CoffeeLoader().open();
    loaders.push(loader);
    loader.close();
    expect(widget.shadowRoot?.activeElement).toBe(inner);
  });
});

describe('CoffeeLoader — courses', () => {
  it('ignore un événement close natif tardif après une réouverture', () => {
    const uninstall = installDialogPolyfill();
    const view = track(openLoader());
    view.loader.close().open();
    view.dialog().dispatchEvent(new Event('close'));
    expect(view.loader.isOpen).toBe(true);
    uninstall();
  });

  it('ignore setProgress pendant « Votre café est prêt ! »', () => {
    const view = track(openLoader({ progress: 20 }));
    void view.loader.complete();
    view.loader.setProgress(50);
    expect(view.loader.progress).toBe(100);
    expect(view.message().textContent).toBe(DEFAULT_MESSAGES.done);
  });
});

describe('CoffeeLoader — mode inline', () => {
  it('s’affiche dans le conteneur sans modale ni vol de focus', () => {
    const uninstall = installDialogPolyfill();
    const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal');
    const trigger = document.createElement('button');
    const container = document.createElement('div');
    document.body.append(trigger, container);
    trigger.focus();
    const loader = new CoffeeLoader({ container, inline: true, progress: 30 }).open();
    loaders.push(loader);
    const dialog = parts(loader).dialog();
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(dialog.hasAttribute('data-inline')).toBe(true);
    expect(showModal).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(trigger);
    loader.close();
    expect(container.childElementCount).toBe(0);
    uninstall();
  });
});
