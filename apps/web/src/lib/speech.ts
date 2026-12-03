import { useCallback, useEffect, useState } from 'react';

type SpeechWindow = Pick<Window, 'speechSynthesis'> & {
  SpeechSynthesisUtterance?: typeof SpeechSynthesisUtterance;
};

/** Synthèse vocale disponible dans ce navigateur (Web Speech API). */
export function isSpeechSupported(
  win: Partial<SpeechWindow> | undefined = globalThis.window,
): boolean {
  return win?.speechSynthesis !== undefined && typeof win.SpeechSynthesisUtterance === 'function';
}

/** Coupe toute lecture en cours (sans effet si l'API a disparu entre-temps). */
function cancelSpeech(): void {
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}

export interface Speech {
  supported: boolean;
  speaking: boolean;
  speak(text: string): void;
  stop(): void;
}

/** Lecture audio d'un texte en français ; s'arrête quand le composant disparaît. Jamais de lecture automatique. */
export function useSpeech(): Speech {
  const supported = isSpeechSupported();
  const [speaking, setSpeaking] = useState(false);

  const stop = useCallback(() => {
    cancelSpeech();
    setSpeaking(false);
  }, []);

  const speak = useCallback(
    (text: string) => {
      if (!supported) {
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new window.SpeechSynthesisUtterance(text);
      utterance.lang = 'fr-FR';
      utterance.rate = 0.95;
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);
      setSpeaking(true);
      window.speechSynthesis.speak(utterance);
    },
    [supported],
  );

  useEffect(() => cancelSpeech, []);

  return { supported, speaking, speak, stop };
}
