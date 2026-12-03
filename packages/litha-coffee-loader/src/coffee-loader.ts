import { Announcer } from './announcer';
import {
  DEFAULT_ANNOUNCE_INTERVAL,
  DEFAULT_COMPLETE_DELAY,
  DEFAULT_MESSAGE_INTERVAL,
  DEFAULT_MESSAGES,
  THEME_PROPERTIES,
} from './defaults';
import { html } from './dom';
import { createMachine, GLASS_HEIGHT } from './machine';
import { playReadyChime } from './sound';
import { LOADER_CSS } from './styles';
import type {
  CloseReason,
  CoffeeDrink,
  CoffeeLoaderEventMap,
  CoffeeLoaderEventType,
  CoffeeLoaderMessages,
  CoffeeLoaderOptions,
  CoffeeLoaderTheme,
  ReducedMotionSetting,
} from './types';

/** Part du verre remplie à 100 % selon la boisson. */
const DRINK_FILL: Readonly<Record<CoffeeDrink, number>> = {
  espresso: 0.65,
  lungo: 0.85,
  cappuccino: 0.8,
  latte: 0.9,
};

/** Paliers d'annonce de la progression au lecteur d'écran. */
const ANNOUNCE_STEP = 25;
/** En mouvement réduit, le verre se remplit par paliers de 25 %. */
const REDUCED_STEP = 25;

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

let instanceCount = 0;

/** Ramène une valeur dans 0–100 (NaN ⇒ 0). */
export function clampProgress(value: number): number {
  if (Number.isNaN(value)) {
    return 0;
  }
  return Math.min(100, Math.max(0, value));
}

type Listener<K extends CoffeeLoaderEventType> = (event: CoffeeLoaderEventMap[K]) => void;

/**
 * Modale de chargement « machine à café Litha Espresso ».
 *
 * ```ts
 * const loader = new CoffeeLoader({ messages: { title: 'Chargement du musée' } });
 * loader.open();
 * loader.setProgress(42);
 * await loader.complete();
 * ```
 */
export class CoffeeLoader extends EventTarget {
  private readonly doc: Document;
  private readonly container: HTMLElement;
  private readonly host: HTMLElement;
  private readonly dialog: HTMLDialogElement;
  private readonly card: HTMLElement;
  private readonly title: HTMLElement;
  private readonly bar: HTMLElement;
  private readonly percent: HTMLElement;
  private readonly message: HTMLElement;
  private readonly cancelButton: HTMLButtonElement;
  private readonly liquid: SVGElement;
  private readonly announcer: Announcer;
  private readonly motionQuery: MediaQueryList | null;

  private messages: CoffeeLoaderMessages;
  private value: number | null;
  private drinkValue: CoffeeDrink;
  private dismissibleValue: boolean;
  private soundValue: boolean;
  private reducedMotionSetting: ReducedMotionSetting;
  private readonly completeDelay: number;
  private readonly inline: boolean;
  private readonly messageInterval: number;

  private readonly initialProgress: number | null;
  private isOpenValue = false;
  private isDone = false;
  private isDestroyed = false;
  private customMessage: string | null = null;
  private lastAnnouncedStep = -1;
  private rotationIndex = 0;
  private rotationTimer: ReturnType<typeof setInterval> | null = null;
  private completeTimer: ReturnType<typeof setTimeout> | null = null;
  private completion: Promise<void> | null = null;
  private resolveCompletion: (() => void) | null = null;
  private returnFocus: HTMLElement | null = null;

  constructor(options: CoffeeLoaderOptions = {}) {
    super();
    this.doc = options.container?.ownerDocument ?? document;
    this.container = options.container ?? this.doc.body;
    this.messages = mergeMessages(DEFAULT_MESSAGES, options.messages);
    this.initialProgress = options.progress === undefined ? null : clampProgress(options.progress);
    this.value = this.initialProgress;
    this.drinkValue = options.drink ?? 'espresso';
    this.dismissibleValue = options.dismissible ?? false;
    this.soundValue = options.sound ?? false;
    this.reducedMotionSetting = options.reducedMotion ?? 'auto';
    this.completeDelay = options.completeDelay ?? DEFAULT_COMPLETE_DELAY;
    this.messageInterval = options.messageInterval ?? DEFAULT_MESSAGE_INTERVAL;
    this.inline = options.inline ?? false;
    instanceCount += 1;

    const machine = createMachine(this.doc, `lcl-glass-${instanceCount}`);
    this.liquid = machine.liquid;
    this.title = html(this.doc, 'h2', { class: 'lcl__title', id: 'lcl-title', part: 'title' });
    this.bar = html(this.doc, 'div', { class: 'lcl__scene', role: 'progressbar', 'aria-labelledby': 'lcl-title' }, [
      machine.root,
    ]);
    this.percent = html(this.doc, 'p', { class: 'lcl__percent', 'aria-hidden': 'true', part: 'percent' });
    this.message = html(this.doc, 'p', { class: 'lcl__message', id: 'lcl-message', part: 'message' });
    this.cancelButton = html(this.doc, 'button', { class: 'lcl__cancel', type: 'button', part: 'cancel' });
    const live = html(this.doc, 'div', { class: 'lcl__live', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' });
    this.card = html(this.doc, 'div', { class: 'lcl__card', tabindex: '-1', part: 'card' }, [
      this.title,
      this.bar,
      this.percent,
      this.message,
      this.cancelButton,
      live,
    ]);
    this.dialog = html(
      this.doc,
      'dialog',
      { class: 'lcl', 'aria-labelledby': 'lcl-title', 'aria-describedby': 'lcl-message', part: 'dialog' },
      [this.card],
    );
    this.dialog.toggleAttribute('data-inline', this.inline);
    this.announcer = new Announcer(live, options.announceInterval ?? DEFAULT_ANNOUNCE_INTERVAL);

    this.host = html(this.doc, 'div', { 'data-litha-coffee-loader': '' });
    const root = this.host.attachShadow({ mode: 'open' });
    root.append(html(this.doc, 'style', {}, [LOADER_CSS]), this.dialog);
    this.setTheme(options.theme ?? {});

    this.cancelButton.addEventListener('click', () => this.cancel());
    this.dialog.addEventListener('cancel', (event) => this.onEscape(event));
    this.dialog.addEventListener('close', () => this.onNativeClose());
    this.dialog.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        this.onEscape(event);
      }
    });

    const view = this.doc.defaultView;
    this.motionQuery = typeof view?.matchMedia === 'function' ? view.matchMedia(REDUCED_MOTION_QUERY) : null;
    this.motionQuery?.addEventListener('change', this.onMotionChange);

    this.render();
  }

  /** `true` entre `open()` et la fermeture. */
  get isOpen(): boolean {
    return this.isOpenValue;
  }

  /** Progression 0–100, ou `null` en mode indéterminé. */
  get progress(): number | null {
    return this.value;
  }

  /** `true` si le mouvement réduit est actif (préférence système ou option). */
  get reducedMotion(): boolean {
    if (this.reducedMotionSetting === 'auto') {
      return this.motionQuery?.matches ?? false;
    }
    return this.reducedMotionSetting === 'always';
  }

  /** Ouvre la modale (sans effet si elle est déjà ouverte). */
  open(): this {
    this.assertUsable();
    if (this.isOpenValue) {
      return this;
    }
    this.isOpenValue = true;
    this.clearCompleteTimer();
    this.lastAnnouncedStep = -1;
    this.rotationIndex = 0;
    if (this.isDone) {
      this.isDone = false;
      this.value = this.initialProgress;
      this.dialog.removeAttribute('data-state');
    }
    if (!this.host.isConnected) {
      this.container.append(this.host);
    }
    if (this.inline) {
      this.dialog.setAttribute('open', '');
    } else {
      this.returnFocus = activeElementOf(this.doc);
      this.showModal();
      this.focusInside();
    }
    this.render();
    this.announcer.say(this.messages.title);
    this.syncRotation();
    this.emit('open', null);
    return this;
  }

  /**
   * Passe en mode déterminé et règle la progression (0–100).
   * `null` repasse en mode indéterminé.
   */
  setProgress(value: number | null): this {
    this.assertUsable();
    if (this.isDone) {
      return this;
    }
    this.value = value === null ? null : clampProgress(value);
    this.render();
    this.syncRotation();
    if (this.value !== null) {
      this.announceProgress(this.value);
      this.emit('progress', { value: this.value });
    }
    return this;
  }

  /** Repasse en mode indéterminé (attente sans durée connue). */
  setIndeterminate(): this {
    return this.setProgress(null);
  }

  /** Remplace le message affiché (`null` revient aux messages d'étape). */
  setMessage(text: string | null): this {
    this.assertUsable();
    this.customMessage = text;
    this.render();
    if (text !== null && this.isOpenValue) {
      this.announcer.say(text);
    }
    return this;
  }

  /** Met à jour les messages (fusionnés avec les messages courants). */
  setMessages(messages: Partial<CoffeeLoaderMessages>): this {
    this.assertUsable();
    this.messages = mergeMessages(this.messages, messages);
    this.render();
    return this;
  }

  /** Applique des couleurs ou formes (`null` ou `''` rétablit la valeur par défaut). */
  setTheme(theme: Partial<Record<keyof CoffeeLoaderTheme, string | null>>): this {
    for (const [key, value] of Object.entries(theme) as Array<[keyof CoffeeLoaderTheme, string | null]>) {
      const property = THEME_PROPERTIES[key];
      if (value) {
        this.host.style.setProperty(property, value);
      } else {
        this.host.style.removeProperty(property);
      }
    }
    return this;
  }

  /** Change la boisson préparée. */
  setDrink(drink: CoffeeDrink): this {
    this.drinkValue = drink;
    this.render();
    return this;
  }

  /** Autorise ou non la fermeture par Échap et le bouton « Annuler ». */
  setDismissible(dismissible: boolean): this {
    this.dismissibleValue = dismissible;
    this.render();
    return this;
  }

  /** Active ou coupe le carillon de fin (coupé par défaut). */
  setSound(sound: boolean): this {
    this.soundValue = sound;
    return this;
  }

  /** Force (`always`), interdit (`never`) ou suit (`auto`) le mouvement réduit. */
  setReducedMotion(setting: ReducedMotionSetting): this {
    this.reducedMotionSetting = setting;
    this.render();
    return this;
  }

  /**
   * Remplit le verre, affiche « Votre café est prêt ! » puis ferme la modale après `completeDelay`.
   * La promesse se résout à la fermeture.
   */
  complete(): Promise<void> {
    this.assertUsable();
    if (!this.isOpenValue) {
      return Promise.resolve();
    }
    if (this.completion) {
      return this.completion;
    }
    this.value = 100;
    this.isDone = true;
    this.dialog.setAttribute('data-state', 'done');
    this.stopRotation();
    this.render();
    this.announcer.sayNow(this.messages.done);
    if (this.soundValue) {
      playReadyChime(this.doc.defaultView);
    }
    this.emit('progress', { value: 100 });
    this.emit('complete', null);
    this.completion = new Promise<void>((resolve) => {
      this.resolveCompletion = resolve;
    });
    this.completeTimer = setTimeout(() => this.finish('complete'), this.completeDelay);
    return this.completion;
  }

  /** Ferme la modale tout de suite. */
  close(): this {
    if (this.isOpenValue) {
      this.finish('api');
    }
    return this;
  }

  /** Ferme la modale, retire le DOM et libère les écouteurs. */
  destroy(): void {
    if (this.isDestroyed) {
      return;
    }
    this.close();
    this.motionQuery?.removeEventListener('change', this.onMotionChange);
    this.host.remove();
    this.isDestroyed = true;
  }

  /** Raccourci typé pour `addEventListener` ; renvoie la fonction de désabonnement. */
  on<K extends CoffeeLoaderEventType>(type: K, listener: Listener<K>): () => void {
    const handler = (event: Event): void => listener(event as CoffeeLoaderEventMap[K]);
    this.addEventListener(type, handler);
    return () => this.removeEventListener(type, handler);
  }

  private cancel(): void {
    if (!this.isOpenValue || !this.dismissibleValue) {
      return;
    }
    this.emit('cancel', null);
    this.finish('cancel');
  }

  private readonly onMotionChange = (): void => {
    this.render();
  };

  /** Le navigateur a fermé la modale lui-même (Échap répété) : on le traite comme une annulation. */
  private onNativeClose(): void {
    // L'événement `close` arrive après coup : s'il suit un close() + open(), la modale est de nouveau ouverte.
    if (this.isOpenValue && !this.dialog.hasAttribute('open')) {
      this.emit('cancel', null);
      this.finish('cancel');
    }
  }

  private onEscape(event: Event): void {
    event.preventDefault();
    this.cancel();
  }

  private finish(reason: CloseReason): void {
    this.clearCompleteTimer();
    this.stopRotation();
    this.isOpenValue = false;
    if (typeof this.dialog.close === 'function') {
      this.dialog.close();
    }
    for (const attribute of ['open', 'aria-modal', 'data-fallback']) {
      this.dialog.removeAttribute(attribute);
    }
    this.announcer.reset();
    this.host.remove();
    this.completion = null;
    this.resolveCompletion?.();
    this.resolveCompletion = null;
    const target = this.returnFocus;
    this.returnFocus = null;
    if (target?.isConnected) {
      target.focus();
    }
    this.emit('close', { reason });
  }

  private showModal(): void {
    if (typeof this.dialog.showModal === 'function') {
      this.dialog.showModal();
      return;
    }
    this.dialog.setAttribute('open', '');
    this.dialog.setAttribute('aria-modal', 'true');
    this.dialog.setAttribute('data-fallback', '');
  }

  /** Focus sur « Annuler » si la modale est refermable, sinon sur la carte (cible non interactive). */
  private focusInside(): void {
    const target = this.dismissibleValue ? this.cancelButton : this.card;
    target.focus();
  }

  private render(): void {
    const dialog = this.dialog;
    const determinate = this.value !== null;
    dialog.setAttribute('data-mode', determinate ? 'determinate' : 'indeterminate');
    dialog.setAttribute('data-drink', this.drinkValue);
    dialog.setAttribute('data-motion', this.reducedMotion ? 'reduced' : 'full');
    dialog.toggleAttribute('data-empty', this.value === 0);

    this.title.textContent = this.messages.title;
    this.cancelButton.textContent = this.messages.cancel;
    this.cancelButton.hidden = !this.dismissibleValue;
    this.message.textContent = this.currentMessage();
    this.renderProgress();
  }

  private renderProgress(): void {
    const bar = this.bar;
    bar.setAttribute('aria-valuemin', '0');
    bar.setAttribute('aria-valuemax', '100');
    if (this.value === null) {
      bar.removeAttribute('aria-valuenow');
      bar.setAttribute('aria-valuetext', this.messages.indeterminate);
      this.percent.textContent = '';
      this.liquid.style.transform = this.reducedMotion ? `translateY(-${this.levelFor(50)}px)` : '';
      return;
    }
    const rounded = Math.round(this.value);
    const label = this.messages.progress.replace('{percent}', String(rounded));
    bar.setAttribute('aria-valuenow', String(rounded));
    bar.setAttribute('aria-valuetext', label);
    this.percent.textContent = label;
    const shown = this.reducedMotion ? Math.floor(this.value / REDUCED_STEP) * REDUCED_STEP : this.value;
    this.liquid.style.transform = `translateY(-${this.levelFor(shown)}px)`;
  }

  /** Hauteur de café (unités SVG) pour une progression donnée. */
  private levelFor(value: number): number {
    return Math.round(GLASS_HEIGHT * DRINK_FILL[this.drinkValue] * value) / 100;
  }

  private currentMessage(): string {
    if (this.isDone) {
      return this.messages.done;
    }
    if (this.customMessage !== null) {
      return this.customMessage;
    }
    const steps = this.messages.steps;
    if (steps.length === 0) {
      return '';
    }
    if (this.value === null) {
      return steps[this.rotationIndex % steps.length] ?? '';
    }
    const index = Math.min(steps.length - 1, Math.floor((this.value / 100) * steps.length));
    return steps[index] ?? '';
  }

  private announceProgress(value: number): void {
    if (!this.isOpenValue) {
      return;
    }
    const step = Math.floor(value / ANNOUNCE_STEP);
    if (step === this.lastAnnouncedStep) {
      return;
    }
    this.lastAnnouncedStep = step;
    const label = this.messages.progress.replace('{percent}', String(Math.round(value)));
    this.announcer.say(`${label} — ${this.currentMessage()}`);
  }

  /** En mode indéterminé, fait défiler les messages d'étape. */
  private syncRotation(): void {
    const shouldRotate =
      this.isOpenValue && this.value === null && this.customMessage === null && this.messages.steps.length > 1;
    if (!shouldRotate) {
      this.stopRotation();
      return;
    }
    this.rotationTimer ??= setInterval(() => {
      this.rotationIndex += 1;
      this.render();
    }, this.messageInterval);
  }

  private stopRotation(): void {
    if (this.rotationTimer !== null) {
      clearInterval(this.rotationTimer);
      this.rotationTimer = null;
    }
  }

  private clearCompleteTimer(): void {
    if (this.completeTimer !== null) {
      clearTimeout(this.completeTimer);
      this.completeTimer = null;
    }
  }

  private assertUsable(): void {
    if (this.isDestroyed) {
      throw new Error('CoffeeLoader détruit : créez une nouvelle instance.');
    }
  }

  private emit<K extends CoffeeLoaderEventType>(type: K, detail: CoffeeLoaderEventMap[K]['detail']): void {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }
}

function mergeMessages(
  base: Readonly<CoffeeLoaderMessages>,
  patch: Partial<CoffeeLoaderMessages> | undefined,
): CoffeeLoaderMessages {
  return { ...base, ...patch, steps: [...(patch?.steps ?? base.steps)] };
}

/** Élément actif, en traversant les shadow roots. */
function activeElementOf(doc: Document): HTMLElement | null {
  let active: Element | null = doc.activeElement;
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }
  return active instanceof HTMLElement ? active : null;
}
