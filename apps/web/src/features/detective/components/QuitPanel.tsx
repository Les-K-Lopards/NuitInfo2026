import { useEffect, useRef } from 'react';
import styles from '../Argus.module.css';
import type { ArgusCopy } from '../copy';

export type QuitPanelProps = Readonly<{
  copy: ArgusCopy;
  canExport: boolean;
  onExport: () => void;
  onRestart: () => void;
}>;

export function QuitPanel({ copy, canExport, onExport, onRestart }: QuitPanelProps) {
  const message = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    message.current?.focus();
  }, []);
  return (
    <div className={styles.quitPanel}>
      <p ref={message} tabIndex={-1}>
        {copy.quitMessage}
      </p>
      <div className={styles.actions}>
        {canExport ? (
          <button type="button" className={styles.secondary} onClick={onExport}>
            {copy.exportButton}
          </button>
        ) : null}
        <button type="button" className={styles.primary} onClick={onRestart}>
          {copy.restartButton}
        </button>
      </div>
    </div>
  );
}
