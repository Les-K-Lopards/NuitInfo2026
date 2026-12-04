import { describe, expect, it, vi } from 'vitest';
import { createMotionLoop, type FrameClock } from './motionLoop';

function fakeClock() {
  let time = 1000;
  let pending: ((time: number) => void) | undefined;
  const clock: FrameClock = {
    now: () => time,
    request: vi.fn((callback: (time: number) => void) => {
      pending = callback;
      return 7;
    }),
    cancel: vi.fn(() => {
      pending = undefined;
    }),
  };
  return {
    clock,
    /** Avance le temps puis exécute l'image demandée, s'il y en a une. */
    frame(ms: number) {
      time += ms;
      const callback = pending;
      pending = undefined;
      callback?.(time);
    },
    get waiting() {
      return pending !== undefined;
    },
  };
}

/** Temps total de mouvement transmis à la scène. */
function elapsedSeconds(onMove: ReturnType<typeof vi.fn>) {
  return onMove.mock.calls.reduce((sum, [, elapsed]) => sum + Number(elapsed), 0);
}

function setup() {
  const onMove = vi.fn();
  const frames = fakeClock();
  const loop = createMotionLoop(onMove, frames.clock);
  return { onMove, frames, loop };
}

describe('boucle de déplacement continu', () => {
  it('avance à chaque image tant que la touche est maintenue, puis s’arrête', () => {
    const { onMove, frames, loop } = setup();
    loop.press('forward');
    loop.press('forward');
    expect(frames.clock.request).toHaveBeenCalledOnce();
    frames.frame(16);
    frames.frame(500);
    expect(onMove.mock.calls).toEqual([
      [{ forward: 1, strafe: 0, turn: 0 }, 0.016],
      [{ forward: 1, strafe: 0, turn: 0 }, 0.1],
    ]);
    loop.release('forward');
    frames.frame(16);
    expect(frames.waiting).toBe(false);
    expect(onMove).toHaveBeenCalledTimes(3);
  });

  it('honore un appui bref comme un pas complet', () => {
    const { onMove, frames, loop } = setup();
    loop.press('turnLeft');
    loop.release('turnLeft');
    frames.frame(100);
    expect(frames.waiting).toBe(true);
    frames.frame(100);
    expect(frames.waiting).toBe(false);
    expect(elapsedSeconds(onMove)).toBeCloseTo(0.2);
  });

  it('compte chaque appui bref, même rapproché', () => {
    const { onMove, frames, loop } = setup();
    loop.press('turnLeft');
    loop.release('turnLeft');
    loop.press('turnLeft');
    loop.press('turnLeft');
    loop.release('turnLeft');
    for (let index = 0; index < 4; index += 1) frames.frame(100);
    expect(frames.waiting).toBe(false);
    expect(elapsedSeconds(onMove)).toBeCloseTo(0.4);
  });

  it('reprend un appui relâché mais encore actif', () => {
    const { frames, loop } = setup();
    loop.press('strafeLeft');
    loop.release('strafeLeft');
    loop.press('strafeLeft');
    frames.frame(400);
    expect(frames.waiting).toBe(true);
  });

  it('tout relâcher (fenêtre quittée) arrête sans dernier pas', () => {
    const { onMove, frames, loop } = setup();
    loop.release('backward');
    loop.press('backward');
    loop.releaseAll();
    frames.frame(16);
    expect(onMove).not.toHaveBeenCalled();
    expect(frames.waiting).toBe(false);
  });

  it('annule l’image en attente à la libération', () => {
    const { frames, loop } = setup();
    loop.dispose();
    expect(frames.clock.cancel).not.toHaveBeenCalled();
    loop.press('forward');
    loop.dispose();
    expect(frames.clock.cancel).toHaveBeenCalledWith(7);
    expect(frames.waiting).toBe(false);
  });
});
