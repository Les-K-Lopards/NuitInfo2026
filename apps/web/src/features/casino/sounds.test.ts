import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { playSound, SOUND_NOTES, useCasinoSound } from './sounds';
import { useCasinoStore } from './store';

function fakeAudioContext() {
  const param = { value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() };
  const node = () => ({ connect: vi.fn((target: unknown) => target), start: vi.fn(), stop: vi.fn(), frequency: { ...param }, gain: { ...param }, type: '' });
  return {
    currentTime: 0,
    destination: {},
    createOscillator: vi.fn(node),
    createGain: vi.fn(node),
  };
}

describe('sons du casino', () => {
  beforeEach(() => {
    useCasinoStore.getState().reset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each(Object.keys(SOUND_NOTES) as (keyof typeof SOUND_NOTES)[])('joue une note par fréquence (%s)', (sound) => {
    const context = fakeAudioContext();
    playSound(sound, context as unknown as AudioContext);
    expect(context.createOscillator).toHaveBeenCalledTimes(SOUND_NOTES[sound].length);
  });

  it('réveille un contexte audio suspendu (Safari iOS)', () => {
    const context = { ...fakeAudioContext(), state: 'suspended', resume: vi.fn(async () => undefined) };
    playSound('tick', context as unknown as AudioContext);
    expect(context.resume).toHaveBeenCalled();
  });

  it('ne fait rien sans WebAudio', () => {
    vi.stubGlobal('AudioContext', undefined);
    expect(() => playSound('win')).not.toThrow();
  });

  it('respecte le réglage : coupé par défaut, joue une fois activé', () => {
    const context = fakeAudioContext();
    vi.stubGlobal(
      'AudioContext',
      vi.fn(function construct() {
        return context;
      }),
    );
    const { result, rerender } = renderHook(() => useCasinoSound());
    result.current('win');
    expect(context.createOscillator).not.toHaveBeenCalled();
    useCasinoStore.getState().toggleSound();
    rerender();
    result.current('tick');
    expect(context.createOscillator).toHaveBeenCalledTimes(1);
  });
});
