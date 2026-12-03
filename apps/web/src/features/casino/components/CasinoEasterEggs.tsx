import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Link } from 'react-router';
import { createRng, type Rng } from '@mnemosyne/core/shared';
import { CONSOLE_ART, detectSecret, isTypingTarget, keyOf, pushKey, type SecretCode } from '../easterEggs';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useCasinoSound } from '../sounds';
import { useCasinoStore } from '../store';
import styles from './CasinoEasterEggs.module.css';

interface ChipDrop {
  id: number;
  left: number;
  delay: number;
}

interface Win {
  code: SecretCode;
  bonus: number;
  /** Numéro de la découverte dans la session : rend chaque annonce différente. */
  attempt: number;
  drops: ChipDrop[];
}

const DROP_COUNT = 24;
let consoleSigned = false;

export function winMessage({ code, bonus, attempt }: Pick<Win, 'code' | 'bonus' | 'attempt'>): string {
  if (bonus > 0) {
    return code === 'konami'
      ? `Code Konami ! Pluie de jetons : +${bonus} jetons.`
      : `Triple sept ! La chance sourit aux curieux : +${bonus} jetons.`;
  }
  const again = code === 'konami' ? 'Code Konami ! Vos jetons sont déjà en poche' : 'Triple sept ! Toujours aussi chanceux';
  return `${again} (essai n° ${attempt}).`;
}

function makeDrops(rng: Rng): ChipDrop[] {
  return Array.from({ length: DROP_COUNT }, (_, id) => ({ id, left: rng.int(0, 96), delay: rng.next() * 1.2 }));
}

/**
 * Codes secrets du casino, actifs sur tout le site (monté une fois dans le gabarit). Désactivables
 * (WCAG 2.1.4) ; jamais déclenchés pendant une saisie ; la bannière prend le focus puis le rend.
 */
export function CasinoEasterEggs({ rng: injectedRng }: Readonly<{ rng?: Rng }>) {
  const reducedMotion = useReducedMotion();
  const claimSecret = useCasinoStore((s) => s.claimSecret);
  const enabled = useCasinoStore((s) => s.secretCodes);
  const play = useCasinoSound();
  const [rng] = useState(() => injectedRng ?? createRng());
  const [win, setWin] = useState<Win>();
  const attempts = useRef(0);
  const closeButton = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!consoleSigned) {
      consoleSigned = true;
      // eslint-disable-next-line no-console -- easter egg volontaire : art ASCII pour qui ouvre la console
      console.info(CONSOLE_ART);
    }
  }, []);

  useEffect(() => {
    if (win) {
      closeButton.current?.focus();
    }
  }, [win]);

  const close = () => {
    setWin(undefined);
    previousFocus.current?.focus();
    previousFocus.current = null;
  };

  const onSecret = useEffectEvent((code: SecretCode) => {
    const bonus = claimSecret(code);
    if (bonus > 0) {
      play('jackpot');
    }
    attempts.current += 1;
    if (!win && document.activeElement instanceof HTMLElement) {
      previousFocus.current = document.activeElement;
    }
    setWin({ code, bonus, attempt: attempts.current, drops: makeDrops(rng) });
  });

  const onKey = useEffectEvent((event: KeyboardEvent, buffer: string[]): string[] => {
    if (event.key === 'Escape' && win) {
      close();
      return buffer;
    }
    const key = keyOf(event);
    if (!enabled || key === undefined || isTypingTarget(event.target)) {
      return buffer;
    }
    const next = pushKey(buffer, key);
    const code = detectSecret(next);
    if (code) {
      onSecret(code);
      return [];
    }
    return next;
  });

  useEffect(() => {
    let buffer: string[] = [];
    const listener = (event: KeyboardEvent) => {
      buffer = onKey(event, buffer);
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  return (
    <>
      <p className={styles.srOnly} role="status" aria-live="polite">
        {win ? winMessage(win) : ''}
      </p>
      {win && (
        <div className={styles.overlay}>
          {!reducedMotion &&
            win.code === 'konami' &&
            win.drops.map((drop) => (
              <span
                key={drop.id}
                className={styles.drop}
                style={{ insetInlineStart: `${drop.left}%`, animationDelay: `${drop.delay.toFixed(2)}s` }}
                aria-hidden="true"
              >
                ◉
              </span>
            ))}
          <div className={styles.banner}>
            <p className={styles.jackpot} aria-hidden="true">
              {win.code === 'konami' ? 'JACKPOT !' : '7 7 7'}
            </p>
            <p>{winMessage(win)}</p>
            {win.code === 'triple-sept' && <Link to="/casino/roue">Tenter la Roue du Destin</Link>}
            <button type="button" ref={closeButton} onClick={close}>
              Fermer
            </button>
          </div>
        </div>
      )}
    </>
  );
}
