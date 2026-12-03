import { useEffect, useRef, useState } from 'react';
import { useCoffeeLoader } from '../cafe/useCoffeeLoader';
import { ExhibitCard } from '../museum/ExhibitCard';
import { exhibits, getExhibit } from '@mnemosyne/content';
import { useCasinoStore } from '../casino/store';
import type { mountGallery } from './gallery';
import { MuseumMap } from './MuseumMap';
import { guidedStops } from './navigation';
import styles from './gallery.module.css';

export function Component() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const gallery = useRef<ReturnType<typeof mountGallery> | undefined>(undefined);
  const [position, setPosition] = useState({ x: 0, z: 8 });
  const [unavailable, setUnavailable] = useState(false);
  const [ids, setIds] = useState<string[]>([]);
  const [current, select] = useState('');
  const card = current ? getExhibit(current) : undefined;
  const tour = useCasinoStore((state) => state.tourIds);
  const stops = guidedStops(tour, ids);
  const active = stops.indexOf(current);
  const loader = useCoffeeLoader({ context: 'museum3d', dismissible: true });

  useEffect(() => {
    const element = canvas.current;
    if (!element || unavailable) return;
    let cancelled = false;
    loader.open();
    function failed() {
      if (!cancelled) setUnavailable(true);
    }
    void import('./gallery')
      .then(({ mountGallery: mount }) => {
        if (cancelled) return;
        gallery.current = mount(element, {
          onReady(loaded) {
            setIds(loaded);
            void loader.complete().catch(failed);
          },
          onProgress: loader.setProgress,
          onSelect: select,
          onPosition: setPosition,
          onError: failed,
        });
      })
      .catch(failed);
    return () => {
      cancelled = true;
      loader.close();
      gallery.current?.dispose();
      gallery.current = undefined;
    };
  }, [loader, unavailable]);

  function visit(id: string) {
    gallery.current?.focus(id);
    select(id);
  }

  return (
    <section>
      {unavailable ? (
        <p role="status">
          La galerie 3D est indisponible. Retrouvez les œuvres dans la version 2D.
        </p>
      ) : (
        <>
          <p id="gallery-instructions">
            Dans la scène, déplacez-vous avec les flèches, ZQSD ou WASD. Utilisez Tab pour choisir
            une œuvre puis Entrée pour lire son cartel.
          </p>
          <canvas
            ref={canvas}
            className={styles.scene}
            tabIndex={0}
            aria-label="Galeries du musée"
            aria-describedby="gallery-instructions"
            onKeyDown={(event) => {
              if (
                !event.ctrlKey &&
                !event.altKey &&
                !event.metaKey &&
                gallery.current?.move(event.key)
              )
                event.preventDefault();
            }}
          />
          <MuseumMap position={position} />
          {stops.length > 0 && (
            <button
              type="button"
              disabled={active === stops.length - 1}
              onClick={() => visit(stops[active + 1]!)}
            >
              {active < 0 ? 'Commencer la visite de la Roue' : 'Œuvre suivante du parcours'}
            </button>
          )}
          <ul className={styles.works}>
            {exhibits
              .filter((exhibit) => ids.includes(exhibit.id))
              .map((exhibit) => (
                <li key={exhibit.id}>
                  <button
                    type="button"
                    aria-pressed={current === exhibit.id}
                    onClick={() => visit(exhibit.id)}
                  >
                    {exhibit.title}
                  </button>
                </li>
              ))}
          </ul>
          {card && <ExhibitCard key={card.id} exhibit={card} headingLevel={2} />}
        </>
      )}
    </section>
  );
}
