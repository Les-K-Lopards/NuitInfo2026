/**
 * Sons du casino, synthétisés en WebAudio (aucun fichier audio), coupés par défaut : ils ne jouent que
 * si le visiteur les a activés. Notes courtes et douces, jamais en boucle.
 */
import { useCasinoStore } from './store';

export type CasinoSound = 'tick' | 'win' | 'lose' | 'jackpot';

/** Fréquences (Hz) jouées l'une après l'autre. */
export const SOUND_NOTES: Readonly<Record<CasinoSound, readonly number[]>> = {
  tick: [880],
  win: [523.25, 659.25, 783.99],
  lose: [392, 311.13],
  jackpot: [523.25, 659.25, 783.99, 1046.5],
};

const NOTE_SECONDS = 0.12;
const VOLUME = 0.08;

let sharedContext: AudioContext | undefined;

function audioContext(): AudioContext | undefined {
  if (sharedContext === undefined && typeof globalThis.AudioContext === 'function') {
    sharedContext = new globalThis.AudioContext();
  }
  return sharedContext;
}

/** Joue un son ; sans WebAudio disponible, ne fait rien. */
export function playSound(sound: CasinoSound, context: AudioContext | undefined = audioContext()): void {
  if (!context) {
    return;
  }
  if (context.state === 'suspended') {
    // Safari iOS suspend le contexte hors geste utilisateur : on le réveille, la promesse est sans enjeu.
    context.resume().catch(() => undefined);
  }
  SOUND_NOTES[sound].forEach((frequency, i) => {
    const start = context.currentTime + i * NOTE_SECONDS;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(VOLUME, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + NOTE_SECONDS);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + NOTE_SECONDS);
  });
}

/** Fonction de lecture qui respecte le réglage « sons du casino ». */
export function useCasinoSound(): (sound: CasinoSound) => void {
  const enabled = useCasinoStore((s) => s.sound);
  return (sound) => {
    if (enabled) {
      playSound(sound);
    }
  };
}
