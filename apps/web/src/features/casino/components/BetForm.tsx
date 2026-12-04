import { useId, useState, type FormEvent } from 'react';
import { PAYOUT_TABLE, type Stake, type Verdict } from '@mnemosyne/core/casino';
import styles from './BluffGame.module.css';

interface BetFormProps {
  allowed: readonly Stake[];
  onBet: (guess: Verdict, stake: Stake) => void;
}

const percent = (value: number) => `${Math.round(value * 100)} %`;
const chips = (n: number) => `${n} ${n > 1 ? 'jetons' : 'jeton'}`;

export function stakeLabel(row: (typeof PAYOUT_TABLE)[number]): string {
  return `Mise ${row.stake}, sûr à ${percent(row.confidence)} : gagne ${chips(row.win)} si vous avez raison, en perd ${-row.lose} sinon`;
}

/** Verdict + mise (= niveau de confiance), entièrement au clavier : deux groupes de boutons radio. */
export function BetForm({ allowed, onBet }: Readonly<BetFormProps>) {
  const [guess, setGuess] = useState<Verdict>();
  const [stake, setStake] = useState<Stake>(allowed[0] ?? 1);
  const hintId = useId();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (guess) {
      onBet(guess, stake);
    }
  };
  return (
    <form className={styles.form} onSubmit={submit}>
      <fieldset className={styles.fieldset}>
        <legend>Votre verdict</legend>
        {(['vrai', 'bluff'] as const).map((value) => (
          <label key={value} className={styles.choice}>
            <input type="radio" name="verdict" value={value} checked={guess === value} onChange={() => setGuess(value)} />
            {value === 'vrai' ? 'Vrai : c’est arrivé' : 'Bluff : c’est inventé'}
          </label>
        ))}
      </fieldset>
      <fieldset className={styles.fieldset}>
        <legend>Votre mise, c’est votre confiance</legend>
        {PAYOUT_TABLE.map((row) => (
          <label key={row.stake} className={styles.choice}>
            <input
              type="radio"
              name="stake"
              value={row.stake}
              checked={stake === row.stake}
              disabled={!allowed.includes(row.stake)}
              onChange={() => setStake(row.stake)}
            />
            {stakeLabel(row)}
          </label>
        ))}
      </fieldset>
      <button type="submit" className={styles.primary} disabled={!guess} aria-describedby={hintId}>
        Les jeux sont faits
      </button>
      <p id={hintId} className={styles.hint}>
        {guess ? 'Prêt : validez votre verdict et votre mise.' : 'Choisissez d’abord « Vrai » ou « Bluff ».'}
      </p>
    </form>
  );
}
