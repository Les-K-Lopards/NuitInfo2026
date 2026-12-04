import { MIN_PRESS_SECONDS, motionOf, type Action, type Motion } from './navigation';

/** Horloge d'images : celle du navigateur en production, une horloge simulée dans les tests. */
export interface FrameClock {
  now(): number;
  request(callback: (time: number) => void): number;
  cancel(handle: number): void;
}

const browserClock: FrameClock = {
  now: () => performance.now(),
  request: (callback) => requestAnimationFrame(callback),
  cancel: (handle) => cancelAnimationFrame(handle),
};

/** Plus longue image prise en compte : au retour d'un onglet caché, le visiteur ne se téléporte pas. */
const MAX_FRAME_SECONDS = 0.1;

interface Hold {
  /** Le mouvement dure au moins jusqu'à cet instant, même si l'appui est relâché avant. */
  until: number;
  released: boolean;
}

const MIN_PRESS_MS = MIN_PRESS_SECONDS * 1000;

/**
 * Boucle de déplacement continu : tant qu'une action est maintenue (touche, bouton), elle appelle
 * `onMove` à chaque image avec le temps écoulé. Elle s'arrête d'elle-même : rendu à la demande.
 */
export function createMotionLoop(
  onMove: (motion: Motion, seconds: number) => void,
  clock: FrameClock = browserClock,
) {
  const held = new Map<Action, Hold>();
  let frame: number | undefined;
  let last = 0;

  function tick(time: number) {
    const seconds = Math.min(Math.max(time - last, 0) / 1000, MAX_FRAME_SECONDS);
    last = time;
    if (held.size > 0) onMove(motionOf(held.keys()), seconds);
    for (const [action, hold] of held) {
      if (hold.released && time >= hold.until) held.delete(action);
    }
    frame = held.size > 0 ? clock.request(tick) : undefined;
  }

  return {
    press(action: Action) {
      const now = clock.now();
      const hold = held.get(action);
      if (hold === undefined) held.set(action, { until: now + MIN_PRESS_MS, released: false });
      else if (hold.released) {
        hold.until = Math.max(hold.until, now) + MIN_PRESS_MS;
        hold.released = false;
      }
      if (frame !== undefined) return;
      last = now;
      frame = clock.request(tick);
    },
    /** Le relâchement prend effet une fois l'appui minimal accompli : chaque clic bref fait un pas. */
    release(action: Action) {
      const hold = held.get(action);
      if (hold) hold.released = true;
    },
    releaseAll() {
      held.clear();
    },
    dispose() {
      held.clear();
      if (frame !== undefined) clock.cancel(frame);
      frame = undefined;
    },
  };
}
