import { memo, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router';
import { Button, LiveRegion } from '../../design';
import { useCoffeeLoader } from '../cafe/useCoffeeLoader';
import { ExhibitCard } from '../museum/ExhibitCard';
import { exhibits, getExhibit } from '@mnemosyne/content';
import { useCasinoStore } from '../casino/store';
import type { Gallery } from './gallery';
import { locationName } from './layout';
import { MoveControls, type MoveHandlers } from './MoveControls';
import { MuseumMap } from './MuseumMap';
import { actionForKey, guidedStops, type Action, type Pose } from './navigation';
import styles from './gallery.module.css';

/** Touche de déplacement, hors raccourcis du navigateur (Ctrl, Alt, Cmd). */
function movementKey(event: KeyboardEvent): Action | undefined {
  if (event.ctrlKey || event.altKey || event.metaKey) return undefined;
  return actionForKey(event.key);
}

const WorkList = memo(function WorkList({
  ids,
  current,
  onVisit,
}: Readonly<{ ids: readonly string[]; current: string; onVisit: (id: string) => void }>) {
  return (
    <ul className={styles.works}>
      {exhibits
        .filter((exhibit) => ids.includes(exhibit.id))
        .map((exhibit) => (
          <li key={exhibit.id}>
            <Button
              variant="secondary"
              className={styles.work}
              aria-pressed={current === exhibit.id}
              onClick={() => onVisit(exhibit.id)}
            >
              {exhibit.title}
            </Button>
          </li>
        ))}
    </ul>
  );
});

export function Component() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const gallery = useRef<Gallery | undefined>(undefined);
  const keys = useRef(new Set<Action>());
  const [pose, setPose] = useState<Pose>({ x: 0, z: 8, yaw: 0 });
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
          onPosition: setPose,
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

  const visit = useCallback((id: string) => {
    gallery.current?.focus(id);
    select(id);
  }, []);

  const handlers = useMemo<MoveHandlers>(
    () => ({
      press: (action) => gallery.current?.press(action),
      release: (action) => gallery.current?.release(action),
      step: (action) => gallery.current?.step(action),
    }),
    [],
  );

  function keyDown(event: KeyboardEvent<HTMLCanvasElement>) {
    const action = movementKey(event);
    if (!action) return;
    event.preventDefault();
    keys.current.add(action);
    gallery.current?.press(action);
  }

  function keyUp(event: KeyboardEvent<HTMLCanvasElement>) {
    const action = actionForKey(event.key);
    if (!action) return;
    keys.current.delete(action);
    gallery.current?.release(action);
  }

  /** Une touche relâchée hors de la scène ne doit pas faire marcher le visiteur indéfiniment. */
  function blur() {
    for (const action of keys.current) gallery.current?.release(action);
    keys.current.clear();
  }

  if (unavailable) {
    return (
      <p role="status" className={styles.notice}>
        La galerie 3D est indisponible. Retrouvez les œuvres dans la{' '}
        <Link to="/salles">version 2D du musée</Link>.
      </p>
    );
  }

  return (
    <div className={styles.gallery}>
      <div className={styles.layout}>
        <div className={styles.stage}>
          <canvas
            ref={canvas}
            className={styles.scene}
            tabIndex={0}
            aria-label="Galeries du musée"
            aria-describedby="gallery-instructions"
            onKeyDown={keyDown}
            onKeyUp={keyUp}
            onBlur={blur}
          />
          <MoveControls handlers={handlers} />
        </div>
        <div className={styles.aside}>
          <MuseumMap pose={pose} />
          <LiveRegion message={`Vous êtes dans : ${locationName(pose)}`} />
          {stops.length > 0 && (
            <Button
              disabled={active === stops.length - 1}
              onClick={() => visit(stops[active + 1]!)}
            >
              {active < 0 ? 'Commencer la visite de la Roue' : 'Œuvre suivante du parcours'}
            </Button>
          )}
          <section aria-labelledby="gallery-works" className={styles.worksSection}>
            <h2 id="gallery-works" className={styles.worksTitle}>
              Se placer devant une œuvre
            </h2>
            <WorkList ids={ids} current={current} onVisit={visit} />
          </section>
        </div>
      </div>
      {card && <ExhibitCard key={card.id} exhibit={card} headingLevel={2} />}
    </div>
  );
}
