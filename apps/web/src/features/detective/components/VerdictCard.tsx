import { percent, type Verdict } from '@mnemosyne/core/detective';
import { useEffect, useRef } from 'react';
import styles from '../Argus.module.css';
import type { ArgusCopy } from '../copy';

export type VerdictCardProps = Readonly<{
  verdict: Verdict;
  copy: ArgusCopy;
  onExport: () => void;
  onRestart: () => void;
}>;

function labelText(verdict: Verdict, copy: ArgusCopy): string {
  if (verdict.label === 'humain') return copy.verdictHuman;
  if (verdict.label === 'ia') return copy.verdictAi;
  return copy.verdictUndecided;
}

export function VerdictCard({ verdict, copy, onExport, onRestart }: VerdictCardProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  return (
    <section className={styles.verdict} aria-labelledby="argus-verdict-title" data-label={verdict.label}>
      <h2 id="argus-verdict-title" ref={heading} tabIndex={-1}>
        {copy.verdictTitle} : <span className={styles.verdictLabel}>{labelText(verdict, copy)}</span>
      </h2>
      <p>
        Probabilité d’être une IA selon Argus : <strong>{percent(verdict.probabilityAi)}</strong>
      </p>
      {verdict.label === 'humain' ? <p className={styles.vip}>{copy.vipGranted}</p> : null}
      <h3>{copy.verdictReasonsTitle}</h3>
      <ol>
        {verdict.reasons.map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ol>
      <h3>{copy.verdictLimitsTitle}</h3>
      <ul>
        {verdict.limits.map((limit) => (
          <li key={limit}>{limit}</li>
        ))}
      </ul>
      <div className={styles.actions}>
        <button type="button" className={styles.primary} onClick={onExport}>
          {copy.exportButton}
        </button>
        <button type="button" className={styles.secondary} onClick={onRestart}>
          {copy.restartButton}
        </button>
      </div>
    </section>
  );
}
