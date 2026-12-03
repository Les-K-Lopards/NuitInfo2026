import { useState } from 'react';
import { Button } from '../../../design';
import styles from '../pages/CafePage.module.css';

interface CopyBlockProps {
  /** Légende visible du bloc de code. */
  label: string;
  code: string;
}

type CopyState = 'idle' | 'copied' | 'failed';

const FEEDBACK: Readonly<Record<CopyState, string>> = {
  idle: '',
  copied: 'Code copié dans le presse-papiers.',
  failed: 'Copie impossible : sélectionnez le code à la main.',
};

/** Bloc de code avec bouton « Copier » et retour annoncé aux lecteurs d'écran. */
export function CopyBlock({ label, code }: Readonly<CopyBlockProps>) {
  const [state, setState] = useState<CopyState>('idle');

  const copy = (): void => {
    const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard;
    if (clipboard === undefined) {
      setState('failed');
      return;
    }
    clipboard.writeText(code).then(
      () => setState('copied'),
      () => setState('failed'),
    );
  };

  return (
    <figure className={styles.copyBlock}>
      <figcaption className={styles.label}>{label}</figcaption>
      <pre className={styles.code}>
        <code>{code}</code>
      </pre>
      <div className={styles.copyBar}>
        <Button variant="secondary" onClick={copy}>
          Copier
        </Button>
        <p role="status" className={styles.feedback}>
          {FEEDBACK[state]}
        </p>
      </div>
    </figure>
  );
}
