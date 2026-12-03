import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { isSpeechSupported, useSpeech } from './speech';

class FakeUtterance {
  lang = '';
  rate = 1;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(readonly text: string) {}
}

function stubSpeech() {
  const synth = { speak: vi.fn(), cancel: vi.fn() };
  vi.stubGlobal('speechSynthesis', synth);
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
  return synth;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('isSpeechSupported', () => {
  it('détecte l’absence de l’API', () => {
    expect(isSpeechSupported(undefined)).toBe(false);
    expect(isSpeechSupported({})).toBe(false);
  });
});

describe('useSpeech', () => {
  it('lit en français, signale la lecture puis s’arrête', () => {
    const synth = stubSpeech();
    const { result, unmount } = renderHook(() => useSpeech());
    expect(result.current.supported).toBe(true);

    act(() => result.current.speak('Bonjour'));
    const utterance = synth.speak.mock.calls[0]?.[0] as FakeUtterance;
    expect(utterance).toMatchObject({ text: 'Bonjour', lang: 'fr-FR' });
    expect(result.current.speaking).toBe(true);

    act(() => utterance.onend?.());
    expect(result.current.speaking).toBe(false);

    act(() => result.current.speak('Encore'));
    const second = synth.speak.mock.calls[1]?.[0] as FakeUtterance;
    act(() => second.onerror?.());
    expect(result.current.speaking).toBe(false);

    act(() => result.current.stop());
    expect(synth.cancel).toHaveBeenCalled();
    unmount();
    expect(synth.cancel.mock.calls.length).toBeGreaterThanOrEqual(3);
  });

  it('ne fait rien sans synthèse vocale', () => {
    const { result, unmount } = renderHook(() => useSpeech());
    expect(result.current.supported).toBe(false);
    act(() => result.current.speak('Rien'));
    act(() => result.current.stop());
    expect(result.current.speaking).toBe(false);
    unmount();
  });
});
