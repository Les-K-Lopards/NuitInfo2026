import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import type { BetOutcome, BluffRoundCard } from '@mnemosyne/core/casino';
import styles from './BluffGame.module.css';

export interface RoundResult {
  outcome: BetOutcome;
  /** Manche d'entraînement : aucun jeton en jeu. */
  practice: boolean;
  /** Récompense d'apprentissage « bluff démasqué » (0 si déjà obtenue). */
  bonus: number;
}

interface BluffRevealProps {
  card: BluffRoundCard;
  result: RoundResult;
}

const plural = (n: number) => (Math.abs(n) > 1 ? 'jetons' : 'jeton');

export function chipsLabel({ outcome, practice, bonus }: RoundResult): string {
  const parts: string[] = [];
  if (practice) {
    parts.push('Manche d’entraînement : aucun jeton en jeu.');
  } else if (outcome.chips === 0) {
    parts.push('Aucun jeton gagné ni perdu.');
  } else {
    const sign = outcome.chips > 0 ? '+' : '';
    parts.push(`${sign}${outcome.chips} ${plural(outcome.chips)}.`);
  }
  if (bonus > 0) {
    parts.push(`+${bonus} ${plural(bonus)} pour avoir démasqué un bluff.`);
  }
  return parts.join(' ');
}

/** Révélation : verdict, explication, lien vers la vraie œuvre et sources. Reçoit le focus. */
export function BluffReveal({ card, result }: Readonly<BluffRevealProps>) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  const { correct } = result.outcome;
  const truth = card.truth === 'vrai' ? 'C’était vrai, et sourcé.' : 'C’était un bluff de Fortuna.';
  return (
    <section className={correct ? styles.win : styles.loss} aria-labelledby="bluff-reveal-title">
      <h2 id="bluff-reveal-title" ref={heading} tabIndex={-1}>
        {correct ? 'Bien vu !' : 'Fortuna vous a eu !'}
      </h2>
      <p>
        <strong>{truth}</strong> {chipsLabel(result)}
      </p>
      <p>{card.explanation}</p>
      {card.exhibitId && (
        <p>
          <Link to={`/oeuvres/${card.exhibitId}`}>Voir la vraie histoire au musée</Link>
        </p>
      )}
      {card.sources.length > 0 && (
        <ul aria-label="Sources">
          {card.sources.map((source) => (
            <li key={source.url}>
              <a href={source.url} target="_blank" rel="noopener noreferrer">
                {source.label} (nouvel onglet)
              </a>
            </li>
          ))}
        </ul>
      )}
      <p className={styles.lesson}>
        Une IA peut inventer un fait avec le même aplomb qu’un fait vrai : on dit qu’elle « hallucine ». Le bon réflexe
        : chercher la source, et ne miser gros que quand on l’a trouvée.
      </p>
    </section>
  );
}
