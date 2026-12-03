import { CoffeeLoader } from '@k-lopards/litha-coffee-loader';
import { useEffect, useRef } from 'react';
import type { SandboxConfig } from '../sandbox';

interface CoffeePreviewProps {
  config: SandboxConfig;
}

/**
 * Aperçu visuel en direct (loader en mode inline) qui suit chaque réglage du bac à sable.
 * Masqué aux technologies d'assistance : le formulaire porte déjà les valeurs, et la vraie
 * modale accessible s'ouvre avec « Lancer la démo ».
 */
export function CoffeePreview({ config }: Readonly<CoffeePreviewProps>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const loaderRef = useRef<CoffeeLoader | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (container === null) {
      return undefined;
    }
    const loader = new CoffeeLoader({ container, inline: true });
    loaderRef.current = loader;
    loader.open();
    return () => {
      loader.destroy();
      loaderRef.current = null;
    };
  }, []);

  useEffect(() => {
    loaderRef.current
      ?.setDrink(config.drink)
      .setReducedMotion(config.reducedMotion ? 'always' : 'never')
      .setMessages({ title: config.title.trim() || ' ' })
      .setMessage(config.message.trim() || null)
      .setTheme({ primary: config.primary, coffee: config.coffee, surface: config.surface })
      .setProgress(config.indeterminate ? null : config.progress);
  }, [config]);

  return <div ref={containerRef} aria-hidden="true" />;
}
