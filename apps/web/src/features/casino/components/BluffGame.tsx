import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import {
  allowedStakes,
  cardFromBluff,
  difficultyFor,
  drawBluffCard,
  resolveBet,
  STAKES,
  type BluffRoundCard,
  type Stake,
  type Verdict,
} from '@mnemosyne/core/casino';
import type { BluffCard, Exhibit } from '@mnemosyne/core/museum';
import { createRng, type Rng } from '@mnemosyne/core/shared';
import { buttonClassName } from '../../../design/Button';
import { useCoffeeLoader } from '../../cafe/useCoffeeLoader';
import { fetchLiveBluff } from '../liveBluff';
import { useCasinoSound } from '../sounds';
import { useCasinoStore } from '../store';
import { BetForm } from './BetForm';
import { BluffReveal, type RoundResult } from './BluffReveal';
import { CalibrationPanel } from './CalibrationPanel';
import styles from './BluffGame.module.css';

interface BluffGameProps {
  exhibits: readonly Exhibit[];
  bluffs: readonly BluffCard[];
  /** Injectables pour les tests (aucun appel réseau, tirages reproductibles). */
  fetchImpl?: typeof fetch;
  rng?: Rng;
}

/** Part des « cartes surprise » confiées à l'IA ; les autres sont de vraies archives. */
export const LIVE_BLUFF_SHARE = 0.5;
/** Le loader café Litha ne s'ouvre que si l'IA tarde : une réponse rapide ne fait rien clignoter. */
const LOADER_DELAY_MS = 800;

const announceCard = (card: BluffRoundCard | undefined) =>
  card ? `Nouvelle carte : ${card.year}, « ${card.title} ».` : 'Le sabot est vide.';

/** Vrai ou Bluff contre Fortuna : une carte, un verdict, une mise de confiance, une révélation. */
export function BluffGame({ exhibits, bluffs, fetchImpl, rng: injectedRng }: Readonly<BluffGameProps>) {
  const balance = useCasinoStore((s) => s.balance);
  const progress = useCasinoStore((s) => s.bluff);
  const recordBluff = useCasinoStore((s) => s.recordBluff);
  const learn = useCasinoStore((s) => s.learn);
  const loader = useCoffeeLoader({ context: 'casino' });
  const play = useCasinoSound();
  const [rng] = useState(() => injectedRng ?? createRng());
  const knownExhibitIds = useMemo(() => new Set(exhibits.map((e) => e.id)), [exhibits]);

  const draw = (pool: readonly BluffCard[] = bluffs) =>
    drawBluffCard(
      { exhibits, bluffs: pool, playerRating: progress.rating, itemRatings: progress.itemRatings, seen: progress.seen },
      rng,
    );
  const [card, setCard] = useState<BluffRoundCard | undefined>(draw);
  const [result, setResult] = useState<RoundResult>();
  const [announcement, setAnnouncement] = useState('');
  const [loading, setLoading] = useState(false);
  const [surprise, setSurprise] = useState(false);
  const cardHeading = useRef<HTMLHeadingElement>(null);
  const focusCard = useRef(false);
  const liveRequest = useRef(0);

  useEffect(() => {
    if (focusCard.current) {
      focusCard.current = false;
      cardHeading.current?.focus();
    }
  }, [card]);

  const showCard = (next: BluffRoundCard | undefined, prefix = '', fromSurprise = false) => {
    focusCard.current = true;
    setSurprise(fromSurprise);
    setCard(next);
    setResult(undefined);
    setAnnouncement(`${prefix}${announceCard(next)}`);
  };

  /** Carte déjà jouée ou solde vide : on joue pour s'entraîner, sans jetons en jeu. */
  const fundedStakes = allowedStakes(balance);
  const practice = card !== undefined && (progress.seen.includes(card.id) || fundedStakes.length === 0);

  const bet = (guess: Verdict, stake: Stake) => {
    if (!card) {
      return;
    }
    const outcome = resolveBet(card, guess, stake);
    const chips = practice ? 0 : outcome.chips;
    play(outcome.correct ? 'win' : 'lose');
    recordBluff({ cardId: card.id, stake, correct: outcome.correct, chips });
    const bonus =
      outcome.correct && card.truth === 'bluff' ? learn({ kind: 'bluff-spotted', targetId: card.id }) : 0;
    setResult({ outcome: { ...outcome, chips }, practice, bonus });
    const verdict = card.truth === 'vrai' ? 'vrai' : 'un bluff';
    setAnnouncement(`${outcome.correct ? 'Bien vu' : 'Raté'} : c’était ${verdict}.`);
  };

  const surpriseCard = async () => {
    const request = ++liveRequest.current;
    if (rng.next() >= LIVE_BLUFF_SHARE) {
      showCard(draw([]), '', true);
      return;
    }
    setLoading(true);
    let live: BluffCard | undefined;
    try {
      live = await loader.run(
        () => fetchLiveBluff(difficultyFor(progress.rating), knownExhibitIds, fetchImpl),
        { openDelay: LOADER_DELAY_MS },
      );
    } catch {
      live = undefined;
    } finally {
      setLoading(false);
    }
    if (request !== liveRequest.current) {
      return;
    }
    showCard(live ? cardFromBluff(live) : draw(), live ? '' : 'Fortuna est à court d’idées. ', live !== undefined);
  };

  return (
    <div className={styles.game}>
      <p className={styles.balance}>
        Solde : <strong>{balance} jetons</strong> · cote d’esprit critique (elle règle la difficulté) :{' '}
        {Math.round(progress.rating)}
      </p>
      {card ? (
        <article className={styles.card} aria-labelledby="bluff-card-title">
          <p className={styles.origin}>
            {surprise
              ? 'Carte surprise de Fortuna : vraie archive, ou bluff inventé à l’instant par son IA ?'
              : 'Carte tirée du sabot de Fortuna'}
          </p>
          <p className={styles.year}>{card.year}</p>
          <h2 id="bluff-card-title" ref={cardHeading} tabIndex={-1}>
            {card.title}
          </h2>
          <p>{card.claim}</p>
        </article>
      ) : (
        <p>Le sabot est vide : aucune carte à jouer pour le moment.</p>
      )}
      {card && !result && practice && (
        <p className={styles.notice}>
          Manche d’entraînement : aucun jeton en jeu{fundedStakes.length === 0 ? ' (solde vide)' : ' (carte déjà jouée)'}.
          Les jetons se gagnent en apprenant : <Link to="/salles">lisez une œuvre du musée</Link> ou démasquez un
          nouveau bluff.
        </p>
      )}
      {card && !result && <BetForm key={card.id} allowed={practice ? STAKES : fundedStakes} onBet={bet} />}
      {card && result && <BluffReveal card={card} result={result} />}
      <p className={styles.live} role="status" aria-live="polite">
        {announcement}
      </p>
      {result && (
        <div className={styles.actions}>
          <button type="button" className={styles.primary} onClick={() => showCard(draw())} disabled={loading}>
            Carte suivante
          </button>
          <button
            type="button"
            className={buttonClassName('secondary')}
            onClick={() => void surpriseCard()}
            disabled={loading}
          >
            {loading ? 'Fortuna réfléchit…' : 'Carte surprise de Fortuna'}
          </button>
        </div>
      )}
      <CalibrationPanel history={progress.history} />
    </div>
  );
}
