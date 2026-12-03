import { percent } from '@mnemosyne/core/detective';
import styles from '../Argus.module.css';

export type SuspicionGaugeProps = Readonly<{
  label: string;
  probabilityAi: number;
  answers: number;
}>;

function mood(p: number): string {
  if (p >= 0.75) return 'Argus est presque sûr d’avoir affaire à une IA.';
  if (p >= 0.55) return 'Argus fronce les sourcils.';
  if (p > 0.45) return 'Argus ne sait pas encore quoi penser.';
  if (p > 0.25) return 'Argus se détend un peu.';
  return 'Argus vous trouve très humain.';
}

/** Jauge de soupçon : valeur lisible en texte, la couleur n'est jamais la seule information. */
export function SuspicionGauge({ label, probabilityAi, answers }: SuspicionGaugeProps) {
  return (
    <div className={styles.gauge}>
      <p className={styles.gaugeHead}>
        <span id="argus-gauge-label">{label}</span>
        <strong>{percent(probabilityAi)} IA</strong>
      </p>
      <meter
        className={styles.meter}
        aria-labelledby="argus-gauge-label"
        min={0}
        max={1}
        low={0.25}
        high={0.75}
        optimum={0}
        value={probabilityAi}
      >
        {percent(probabilityAi)}
      </meter>
      <p className={styles.gaugeMood}>
        {mood(probabilityAi)} Réponses : {answers} sur 5 à 8.
      </p>
    </div>
  );
}
