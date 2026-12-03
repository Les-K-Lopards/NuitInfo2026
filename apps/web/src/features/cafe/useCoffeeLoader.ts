import { CoffeeLoader, type CoffeeLoaderOptions, type ProgressTarget } from '@k-lopards/litha-coffee-loader';
import { getCopy } from '@mnemosyne/content';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useA11yStore } from '../a11y/store';
import { loaderMessages, type LoaderContext } from './messages';

export interface UseCoffeeLoaderOptions extends CoffeeLoaderOptions {
  /** Messages thématisés (aile du musée, casino, Argus…). Par défaut `default`. */
  context?: LoaderContext;
}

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

/** Options effectives : messages du contexte, puis messages explicites. */
function resolveOptions({ context = 'default', messages, ...rest }: UseCoffeeLoaderOptions): CoffeeLoaderOptions {
  return { ...rest, messages: { ...loaderMessages(context, getCopy('loader')), ...messages } };
}

/**
 * Loader café Litha piloté depuis React. La modale n'est créée qu'au premier `open()`
 * et détruite au démontage ; messages, boisson, thème et mouvement réduit suivent les dernières options.
 */
export function useCoffeeLoader(options: UseCoffeeLoaderOptions = {}): CoffeeLoaderControls {
  const siteReducedMotion = useA11yStore((state) => state.reducedMotion);
  const optionsRef = useRef(options);
  const loaderRef = useRef<CoffeeLoader | null>(null);

  useEffect(() => {
    // Le réglage « mouvement réduit » du musée prime, sauf choix explicite de l'appelant.
    optionsRef.current = { ...options, reducedMotion: options.reducedMotion ?? (siteReducedMotion ? 'always' : 'auto') };
  });

  useEffect(
    () => () => {
      loaderRef.current?.destroy();
      loaderRef.current = null;
    },
    [],
  );

  const ensure = useCallback((): CoffeeLoader => {
    const resolved = resolveOptions(optionsRef.current);
    if (loaderRef.current === null) {
      loaderRef.current = new CoffeeLoader(resolved);
    } else {
      loaderRef.current
        .setMessages(resolved.messages ?? {})
        .setDrink(resolved.drink ?? 'espresso')
        .setReducedMotion(resolved.reducedMotion ?? 'auto')
        .setTheme(resolved.theme ?? {});
    }
    return loaderRef.current;
  }, []);

  return useMemo<CoffeeLoaderControls>(
    () => ({
      open: () => {
        const loader = ensure();
        if (!loader.isOpen) {
          loader.setProgress(optionsRef.current.progress ?? null);
        }
        loader.open();
      },
      setProgress: (value) => {
        loaderRef.current?.setProgress(value);
      },
      complete: () => loaderRef.current?.complete() ?? Promise.resolve(),
      close: () => {
        loaderRef.current?.close();
      },
      run: async (task, { openDelay = 0 } = {}) => {
        const loader = ensure();
        loader.setProgress(optionsRef.current.progress ?? null);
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
    }),
    [ensure],
  );
}
