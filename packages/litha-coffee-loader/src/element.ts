import { CoffeeLoader } from './coffee-loader';
import type { CoffeeDrink, CoffeeLoaderEventType, ReducedMotionSetting } from './types';

/** Nom de balise par défaut du Web Component. */
export const ELEMENT_TAG = 'litha-coffee-loader';

const OBSERVED_ATTRIBUTES = ['open', 'progress', 'heading', 'message', 'drink', 'dismissible', 'sound', 'reduced-motion'];
const FORWARDED_EVENTS: readonly CoffeeLoaderEventType[] = ['open', 'progress', 'complete', 'cancel', 'close'];
const DRINKS: readonly CoffeeDrink[] = ['espresso', 'lungo', 'cappuccino', 'latte'];

/** Interface publique de `<litha-coffee-loader>`. */
export interface LithaCoffeeLoaderElement extends HTMLElement {
  /** Instance `CoffeeLoader` pilotée par l'élément. */
  readonly loader: CoffeeLoader;
  /** Progression 0–100, `null` en mode indéterminé (reflète l'attribut `progress`). */
  progress: number | null;
  open(): void;
  close(): void;
  complete(): Promise<void>;
  setProgress(value: number | null): void;
}

function parseProgress(value: string | null): number | null {
  if (value === null || value.trim() === '') {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseDrink(value: string | null): CoffeeDrink {
  return DRINKS.find((drink) => drink === value) ?? 'espresso';
}

function parseMotion(value: string | null): ReducedMotionSetting {
  if (value === 'always' || value === 'never') {
    return value;
  }
  return value === '' ? 'always' : 'auto';
}

function createElementClass(base: typeof HTMLElement): CustomElementConstructor {
  return class LithaCoffeeLoader extends base implements LithaCoffeeLoaderElement {
    static readonly observedAttributes = OBSERVED_ATTRIBUTES;

    private instance: CoffeeLoader | null = null;
    private syncing = false;

    get loader(): CoffeeLoader {
      this.instance ??= this.createLoader();
      return this.instance;
    }

    get progress(): number | null {
      return parseProgress(this.getAttribute('progress'));
    }

    set progress(value: number | null) {
      if (value === null) {
        this.removeAttribute('progress');
      } else {
        this.setAttribute('progress', String(value));
      }
    }

    connectedCallback(): void {
      if (this.hasAttribute('open')) {
        this.loader.open();
      }
    }

    disconnectedCallback(): void {
      this.instance?.destroy();
      this.instance = null;
    }

    attributeChangedCallback(name: string): void {
      if (this.syncing || !this.isConnected) {
        return;
      }
      this.applyAttribute(name);
    }

    open(): void {
      this.toggleAttribute('open', true);
    }

    close(): void {
      this.toggleAttribute('open', false);
    }

    complete(): Promise<void> {
      return this.loader.complete();
    }

    setProgress(value: number | null): void {
      this.progress = value;
    }

    private applyAttribute(name: string): void {
      const loader = this.loader;
      const value = this.getAttribute(name);
      switch (name) {
        case 'open':
          if (value === null) {
            loader.close();
          } else {
            loader.open();
          }
          break;
        case 'progress':
          loader.setProgress(parseProgress(value));
          break;
        case 'heading':
          loader.setMessages(value === null ? {} : { title: value });
          break;
        case 'message':
          loader.setMessage(value);
          break;
        case 'drink':
          loader.setDrink(parseDrink(value));
          break;
        case 'dismissible':
          loader.setDismissible(value !== null);
          break;
        case 'sound':
          loader.setSound(value !== null);
          break;
        default:
          loader.setReducedMotion(parseMotion(value));
      }
    }

    private createLoader(): CoffeeLoader {
      const heading = this.getAttribute('heading');
      const loader = new CoffeeLoader({
        container: this,
        messages: heading === null ? {} : { title: heading },
        progress: parseProgress(this.getAttribute('progress')) ?? undefined,
        drink: parseDrink(this.getAttribute('drink')),
        dismissible: this.hasAttribute('dismissible'),
        sound: this.hasAttribute('sound'),
        reducedMotion: parseMotion(this.getAttribute('reduced-motion')),
      });
      const message = this.getAttribute('message');
      if (message !== null) {
        loader.setMessage(message);
      }
      for (const type of FORWARDED_EVENTS) {
        loader.addEventListener(type, (event) => this.forward(type, event));
      }
      return loader;
    }

    private forward(type: CoffeeLoaderEventType, event: Event): void {
      if (type === 'close') {
        this.syncing = true;
        this.removeAttribute('open');
        this.syncing = false;
      }
      const detail = event instanceof CustomEvent ? (event.detail as unknown) : null;
      this.dispatchEvent(new CustomEvent(`litha-${type}`, { detail, bubbles: true, composed: true }));
    }
  };
}

/**
 * Déclare `<litha-coffee-loader>` (ou `tag`) une seule fois. Sans effet hors navigateur.
 * Renvoie le constructeur enregistré.
 */
export function defineCoffeeLoaderElement(tag: string = ELEMENT_TAG): CustomElementConstructor | undefined {
  const registry = globalThis.customElements as CustomElementRegistry | undefined;
  if (registry === undefined) {
    return undefined;
  }
  const existing = registry.get(tag);
  if (existing) {
    return existing;
  }
  const constructor = createElementClass(globalThis.HTMLElement);
  registry.define(tag, constructor);
  return constructor;
}

declare global {
  interface HTMLElementTagNameMap {
    'litha-coffee-loader': LithaCoffeeLoaderElement;
  }
}
