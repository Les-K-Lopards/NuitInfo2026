import { describe, expect, it } from 'vitest';
import { createTypingRecorder } from './typingRecorder';

function typeAt(times: readonly number[], key = 'a') {
  const recorder = createTypingRecorder(1000);
  for (const t of times) recorder.keyDown(key, t);
  return recorder;
}

describe('createTypingRecorder', () => {
  it('ne mesure rien tant que personne ne tape', () => {
    expect(createTypingRecorder(1000).snapshot(4000, false)).toEqual({
      msToFirstKey: 3000,
      msTotal: 3000,
      keystrokes: 0,
      backspaces: 0,
      pastes: 0,
      pastedChars: 0,
      tabSwitches: 0,
      assistiveTech: false,
    });
  });

  it('compte frappes, corrections, collages et départs d’onglet', () => {
    const recorder = createTypingRecorder(0);
    recorder.keyDown('Shift', 100);
    recorder.keyDown('b', 1500);
    recorder.keyDown('Backspace', 1700);
    recorder.keyDown('Delete', 1800);
    recorder.paste(42);
    recorder.paste(-3);
    recorder.tabHidden();
    expect(recorder.snapshot(5000, true)).toMatchObject({
      msToFirstKey: 1500,
      msTotal: 5000,
      keystrokes: 3,
      backspaces: 2,
      pastes: 2,
      pastedChars: 42,
      tabSwitches: 1,
      assistiveTech: true,
    });
  });

  it('calcule la régularité des pauses à partir de 10 intervalles', () => {
    const steady = typeAt(Array.from({ length: 11 }, (_, i) => 2000 + i * 200)).snapshot(9000, false);
    expect(steady.pauseCv).toBe(0);
    const few = typeAt([2000, 2200, 2400]).snapshot(9000, false);
    expect(few.pauseCv).toBeUndefined();
  });

  it('ignore les longues pauses de réflexion dans le rythme', () => {
    const times = [...Array.from({ length: 11 }, (_, i) => 2000 + i * 100), 60_000];
    expect(typeAt(times).snapshot(61_000, false).pauseCv).toBe(0);
  });

  it('ne renvoie jamais de durée négative', () => {
    expect(typeAt([500]).snapshot(200, false)).toMatchObject({ msToFirstKey: 0, msTotal: 0 });
  });
});
