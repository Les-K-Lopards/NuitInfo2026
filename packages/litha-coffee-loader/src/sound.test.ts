// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CoffeeLoader } from './coffee-loader';
import { playReadyChime } from './sound';

class FakeParam {
  value = 0;
  readonly setValueAtTime = vi.fn();
  readonly exponentialRampToValueAtTime = vi.fn();
}

class FakeNode {
  readonly frequency = new FakeParam();
  readonly gain = new FakeParam();
  type = '';
  readonly start = vi.fn();
  readonly stop = vi.fn();
  connect(target: FakeNode): FakeNode {
    return target;
  }
}

const created: FakeContext[] = [];

class FakeContext {
  readonly currentTime = 2;
  readonly destination = new FakeNode();
  readonly oscillators: FakeNode[] = [];
  readonly close = vi.fn(() => Promise.reject(new Error('déjà fermé')));
  constructor() {
    created.push(this);
  }
  createOscillator(): FakeNode {
    const node = new FakeNode();
    this.oscillators.push(node);
    return node;
  }
  createGain(): FakeNode {
    return new FakeNode();
  }
}

afterEach(() => {
  created.length = 0;
  vi.useRealTimers();
  document.body.replaceChildren();
});

describe('playReadyChime', () => {
  it('joue deux notes puis ferme le contexte audio', () => {
    vi.useFakeTimers();
    expect(playReadyChime({ AudioContext: FakeContext })).toBe(true);
    const [context] = created;
    expect(context?.oscillators.map((node) => node.frequency.value)).toEqual([880, 1318.5]);
    expect(context?.oscillators[1]?.start).toHaveBeenCalledWith(2.15);
    vi.advanceTimersByTime(1000);
    expect(context?.close).toHaveBeenCalled();
  });

  it.each([
    ['sans fenêtre', null],
    ['sans Web Audio', {}],
    ['AudioContext invalide', { AudioContext: 'non' }],
  ])('reste silencieux %s', (_label, view) => {
    expect(playReadyChime(view)).toBe(false);
  });

  it('reste silencieux si le navigateur refuse le contexte audio', () => {
    const refused = function Refused() {
      throw new Error('autoplay');
    };
    expect(playReadyChime({ AudioContext: refused })).toBe(false);
  });
});

describe('CoffeeLoader — son', () => {
  it('est coupé par défaut et ne joue qu’une fois activé', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('AudioContext', FakeContext);
    const loader = new CoffeeLoader({ completeDelay: 10 }).open();
    const first = loader.complete();
    vi.advanceTimersByTime(10);
    await first;
    expect(created).toHaveLength(0);
    loader.setSound(true).open();
    const second = loader.complete();
    vi.advanceTimersByTime(10);
    await second;
    expect(created).toHaveLength(1);
    loader.destroy();
    vi.unstubAllGlobals();
  });
});
