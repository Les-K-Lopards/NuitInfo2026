import { CoffeeLoader } from './coffee-loader';
import type { ProgressTarget } from './track-fetch-progress';
import type { CoffeeLoaderOptions } from './types';

export interface RunOptions {
  /**
   * N'ouvre la modale que si la tâche dure plus de `openDelay` ms : une réponse rapide
   * ne fait pas clignoter de modale. Par défaut 0 (ouverture immédiate).
   */
  openDelay?: number;
}

export interface CoffeeLoaderControls {
  /** Ouvre la modale (indéterminée tant que `setProgress` n'est pas appelé). */
  open: () => void;
  /** Progression réelle 0–100 ; `null` repasse en indéterminé. */
  setProgress: (value: number | null) => void;
  /** « Votre café est prêt ! » puis fermeture ; résolue à la fermeture. */
  complete: () => Promise<void>;
  /** Ferme tout de suite. */
  close: () => void;
  /**
   * Ouvre le loader pendant `task`, puis le termine (succès) ou le ferme (erreur relancée telle quelle).
   * La promesse se résout après la fermeture, focus déjà rendu à l'élément d'origine.
   * `task` reçoit de quoi rapporter une progression réelle (compatible `trackFetchProgress`).
   */
  run: <T>(task: (progress: ProgressTarget) => Promise<T>, options?: RunOptions) => Promise<T>;
}

export interface LoaderController extends CoffeeLoaderControls {
  /** Détruit la modale ; le contrôleur reste utilisable (une nouvelle modale sera créée). */
  destroy: () => void;
}

/** Réapplique les options courantes à un loader existant (elles ont pu changer depuis sa création). */
function applyOptions(loader: CoffeeLoader, options: CoffeeLoaderOptions): void {
  loader
    .setMessages(options.messages ?? {})
    .setDrink(options.drink ?? 'espresso')
    .setDismissible(options.dismissible ?? false)
    .setSound(options.sound ?? false)
    .setReducedMotion(options.reducedMotion ?? 'auto')
    .setTheme(options.theme ?? {});
}

/**
 * Contrôleur commun aux wrappers React et Vue : la modale n'est créée qu'au premier `open()`
 * (compatible SSR) et lit `getOptions()` à chaque ouverture.
 */
export function createLoaderController(getOptions: () => CoffeeLoaderOptions): LoaderController {
  let current: CoffeeLoader | null = null;

  const ensure = (): CoffeeLoader => {
    if (current === null) {
      current = new CoffeeLoader(getOptions());
    } else {
      applyOptions(current, getOptions());
    }
    return current;
  };

  return {
    open: () => {
      const loader = ensure();
      if (!loader.isOpen) {
        loader.setProgress(getOptions().progress ?? null);
      }
      loader.open();
    },
    setProgress: (value) => {
      current?.setProgress(value);
    },
    complete: () => current?.complete() ?? Promise.resolve(),
    close: () => {
      current?.close();
    },
    run: async (task, { openDelay = 0 } = {}) => {
      const loader = ensure();
      loader.setProgress(getOptions().progress ?? null);
      const timer = openDelay > 0 ? setTimeout(() => loader.open(), openDelay) : null;
      if (timer === null) {
        loader.open();
      }
      try {
        const result = await task(loader);
        await loader.complete();
        return result;
      } catch (error) {
        loader.close();
        throw error;
      } finally {
        if (timer !== null) {
          clearTimeout(timer);
        }
      }
    },
    destroy: () => {
      current?.destroy();
      current = null;
    },
  };
}
