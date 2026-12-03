// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Announcer } from './announcer';

describe('Announcer', () => {
  let region: HTMLElement;
  let announcer: Announcer;

  beforeEach(() => {
    vi.useFakeTimers();
    region = document.createElement('div');
    announcer = new Announcer(region, 1000);
  });

  afterEach(() => vi.useRealTimers());

  it('annonce tout de suite la première fois', () => {
    announcer.say('Bonjour');
    expect(region.textContent).toBe('Bonjour');
  });

  it('ne garde que la dernière annonce pendant l’intervalle', () => {
    announcer.say('un');
    announcer.say('deux');
    announcer.say('trois');
    expect(region.textContent).toBe('un');
    vi.advanceTimersByTime(999);
    expect(region.textContent).toBe('un');
    vi.advanceTimersByTime(1);
    expect(region.textContent).toBe('trois');
  });

  it('sayNow passe devant l’annonce en attente', () => {
    announcer.say('un');
    announcer.say('deux');
    announcer.sayNow('prêt');
    vi.advanceTimersByTime(2000);
    expect(region.textContent).toBe('prêt');
  });

  it('reset vide la région et autorise une annonce immédiate', () => {
    announcer.say('un');
    announcer.say('deux');
    announcer.reset();
    expect(region.textContent).toBe('');
    announcer.say('trois');
    expect(region.textContent).toBe('trois');
  });

  it('utilise l’horloge injectée', () => {
    let now = 0;
    const clocked = new Announcer(region, 500, () => now);
    clocked.say('a');
    now = 600;
    clocked.say('b');
    expect(region.textContent).toBe('b');
  });
});
