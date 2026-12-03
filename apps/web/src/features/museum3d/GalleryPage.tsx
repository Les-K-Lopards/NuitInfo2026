import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { exhibits, getExhibit } from '@mnemosyne/content';
import { useCasinoStore } from '../casino/store';
import type { mountGallery } from './gallery';
import { guidedStops } from './navigation';
import styles from './gallery.module.css';

export function Component() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const gallery = useRef<ReturnType<typeof mountGallery> | undefined>(undefined);
  const [unavailable, setUnavailable] = useState(false);
  const [ids, setIds] = useState<string[]>([]);
  const [current, select] = useState('');
  const card = current ? getExhibit(current) : undefined;
  const tour = useCasinoStore((state) => state.tourIds);
  const stops = guidedStops(tour, ids);
  const active = stops.indexOf(current);
  const [progress, setProgress] = useState<number>();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const element = canvas.current;
    if (!element || unavailable) return;
    let cancelled = false;
    function failed() {
      if (!cancelled) setUnavailable(true);
    }
    void import('./gallery')
      .then(({ mountGallery: mount }) => {
        if (cancelled) return;
        gallery.current = mount(element, {
          onReady(loaded) {
            setIds(loaded);
            setReady(true);
          },
          onProgress: setProgress,
          onSelect: select,
          onError: failed,
        });
      })
      .catch(failed);
    return () => {
      cancelled = true;
      gallery.current?.dispose();
      gallery.current = undefined;
    };
  }, [unavailable]);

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
          {!ready && <progress aria-label="Chargement des galeries" max={100} value={progress} />}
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
          <div aria-live="polite">
            {card && (
              <article>
                <h2>{card.title}</h2>
                <p>{card.summary}</p>
                <Link to={`/oeuvres/${card.id}`}>Lire le cartel</Link>
              </article>
            )}
          </div>
        </>
      )}
    </section>
  );
}
