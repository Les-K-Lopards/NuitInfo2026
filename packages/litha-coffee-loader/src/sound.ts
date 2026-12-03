type AudioContextConstructor = new () => AudioContext;

/** Deux notes douces (la5 puis mi6) : « ding-ding », environ 0,8 s, volume faible. */
const NOTES: readonly number[] = [880, 1318.5];
const NOTE_GAP = 0.15;
const NOTE_LENGTH = 0.6;
const PEAK_GAIN = 0.12;
const SILENCE = 0.0001;

function audioContextOf(view: object | null): AudioContextConstructor | null {
  if (view === null || !('AudioContext' in view)) {
    return null;
  }
  const constructor = (view as { AudioContext?: unknown }).AudioContext;
  return typeof constructor === 'function' ? (constructor as AudioContextConstructor) : null;
}

/**
 * Joue le carillon « café prêt », synthétisé (aucun fichier audio).
 * Ne fait rien si Web Audio est absent ou refusé par le navigateur.
 * Renvoie `true` si le carillon a été lancé.
 */
export function playReadyChime(view: object | null): boolean {
  const Context = audioContextOf(view);
  if (Context === null) {
    return false;
  }
  let context: AudioContext;
  try {
    context = new Context();
  } catch {
    // Politique d'autoplay ou contexte audio indisponible : le loader reste silencieux.
    return false;
  }
  const start = context.currentTime;
  NOTES.forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const at = start + index * NOTE_GAP;
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(SILENCE, at);
    gain.gain.exponentialRampToValueAtTime(PEAK_GAIN, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(SILENCE, at + NOTE_LENGTH);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(at);
    oscillator.stop(at + NOTE_LENGTH);
  });
  const lastNoteEnd = (NOTES.length - 1) * NOTE_GAP + NOTE_LENGTH;
  setTimeout(
    () => {
      context.close().catch(() => undefined);
    },
    Math.ceil(lastNoteEnd * 1000) + 100,
  );
  return true;
}
