import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { prefersReducedMotion, useReducedMotion } from './useReducedMotion';

function mockSystemPreference(reduce: boolean) {
  const listeners = new Set<() => void>();
  const media = {
    matches: reduce,
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  };
  vi.stubGlobal('matchMedia', vi.fn(() => media));
  return { media, listeners };
}

describe('useReducedMotion', () => {
  afterEach(() => {
    delete document.documentElement.dataset.motion;
    vi.unstubAllGlobals();
  });

  it.each([
    ['reduce', true],
    ['full', false],
  ])('le réglage du site « %s » prime sur le système', (setting, expected) => {
    mockSystemPreference(!expected);
    document.documentElement.dataset.motion = setting;
    expect(prefersReducedMotion()).toBe(expected);
  });

  it('suit la préférence du système sans réglage du site', () => {
    mockSystemPreference(true);
    expect(prefersReducedMotion()).toBe(true);
  });

  it('vaut false si matchMedia est indisponible', () => {
    vi.stubGlobal('matchMedia', undefined);
    expect(prefersReducedMotion()).toBe(false);
  });

  it('se met à jour quand le réglage du site ou du système change, puis se désabonne', async () => {
    const { media, listeners } = mockSystemPreference(false);
    const { result, unmount } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(false);
    document.documentElement.dataset.motion = 'reduce';
    await act(async () => Promise.resolve());
    expect(result.current).toBe(true);
    delete document.documentElement.dataset.motion;
    media.matches = true;
    act(() => listeners.forEach((fn) => fn()));
    expect(result.current).toBe(true);
    unmount();
    expect(listeners.size).toBe(0);
  });
});
