import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
  boosterRates,
  buildDeck,
  CARDS,
  chanceAtLeastOne,
  formatProbability,
  RARITIES,
  RARITY_LABELS,
  type BoosterResult,
  type ChronoCard,
  type Rarity,
} from '@mnemosyne/core/casino';
import type { Exhibit, Room } from '@mnemosyne/core/museum';
import type { Rng } from '@mnemosyne/core/shared';
import roomStyles from '../../museum/pages/rooms.module.css';
import { useCasinoSound } from '../sounds';
import { useCasinoStore } from '../store';
import panels from './WheelPanels.module.css';
import styles from './ChronoCards.module.css';
import { TableScroll } from './TableScroll';

/** Les raretés absentes de la collection (taux nul) sont nommées sous le tableau plutôt qu'affichées à 0 %. */
export function absentRaritiesNote(rates: Readonly<Record<Rarity, number>>): string {
  const absent = RARITIES.filter((rarity) => rates[rarity] === 0).map((rarity) => RARITY_LABELS[rarity]);
  if (absent.length === 0) {
    return '';
  }
  return `Aucune carte ${absent.join(' ni ')} dans cette collection : leur taux est de 0 %.`;
}

interface ChronoCardsProps {
  rooms: readonly Room[];
  exhibits: readonly Exhibit[];
  /** Textes des œuvres secrètes par salle (contenu), sinon un texte générique. */
  secrets?: Readonly<Record<string, string>>;
  rng?: Rng;
}

const NOT_ENOUGH = `Il faut ${CARDS.boosterCost} jetons : lisez une œuvre ou réussissez un quiz au musée pour en gagner.`;

const DEFAULT_SECRET =
  'Œuvre secrète : une page blanche, datée de 2046, signée « vous ». La suite de cette salle reste à inventer.';

export function boosterMessage(result: BoosterResult, roomTitle: (id: string) => string): string {
  const parts = [
    `Booster ouvert : ${result.newCards.length} nouvelle(s) carte(s) sur ${CARDS.boosterSize}.`,
  ];
  if (result.refund > 0) {
    parts.push(`Doublons recyclés : +${result.refund} jeton(s).`);
  }
  for (const room of result.jackpots) {
    parts.push(
      `JACKPOT ! Salle « ${roomTitle(room)} » complète : +${CARDS.jackpotBonus} jetons et une œuvre secrète.`,
    );
  }
  return parts.join(' ');
}

function CardTile({ card, owned }: Readonly<{ card: ChronoCard; owned: number }>) {
  if (owned === 0) {
    return <li className={styles.hidden}>Carte à découvrir · {RARITY_LABELS[card.rarity]}</li>;
  }
  return (
    <li className={styles[card.rarity]}>
      <span className={styles.year}>{card.year}</span>{' '}
      <Link to={`/oeuvres/${card.exhibitId}`}>{card.title}</Link>
      <span className={styles.meta}>
        {' '}
        · {RARITY_LABELS[card.rarity]}
        {owned > 1 ? ` · ×${owned}` : ''}
      </span>
    </li>
  );
}

/** Cartes Chrono : boosters à taux affichés, collection par salle, jackpot de salle. */
export function ChronoCards({ rooms, exhibits, secrets = {}, rng }: Readonly<ChronoCardsProps>) {
  const balance = useCasinoStore((s) => s.balance);
  const collection = useCasinoStore((s) => s.collection);
  const jackpots = useCasinoStore((s) => s.jackpots);
  const openBooster = useCasinoStore((s) => s.openBooster);
  const play = useCasinoSound();
  const deck = useMemo(() => buildDeck(exhibits), [exhibits]);
  const rates = useMemo(() => boosterRates(deck), [deck]);
  const absentNote = absentRaritiesNote(rates);
  const [announcement, setAnnouncement] = useState('');
  const roomTitle = (id: string) => rooms.find((r) => r.id === id)?.title ?? id;

  const open = () => {
    const result = openBooster(deck, rng);
    if (result) {
      play(result.jackpots.length > 0 ? 'jackpot' : 'tick');
    }
    setAnnouncement(result ? boosterMessage(result, roomTitle) : NOT_ENOUGH);
  };

  return (
    <div className={styles.layout}>
      <TableScroll label="Taux d’apparition">
        <table className={panels.table}>
          <caption>
            Taux d’apparition, exacts pour cette collection (par carte, et au moins une par booster
            de 3)
          </caption>
          <thead>
            <tr>
              <th scope="col">Rareté</th>
              <th scope="col">Par carte</th>
              <th scope="col">Au moins une par booster</th>
            </tr>
          </thead>
          <tbody>
            {RARITIES.filter((rarity) => rates[rarity] > 0).map((rarity) => (
              <tr key={rarity}>
                <th scope="row">{RARITY_LABELS[rarity]}</th>
                <td>{formatProbability(rates[rarity])}</td>
                <td>{formatProbability(chanceAtLeastOne(rates[rarity]))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
      {absentNote && <p>{absentNote}</p>}
      <p>
        Rareté : <strong>Légendaire</strong> pour les hasards heureux, <strong>Épique</strong> pour
        les futurs imaginés, <strong>Rare</strong> pour les œuvres à quiz, <strong>Commune</strong>{' '}
        pour les autres.
      </p>
      <div className={styles.controls}>
        <p>
          Solde : <strong>{balance} jetons</strong>
        </p>
        <button
          type="button"
          className={styles.open}
          onClick={open}
          aria-disabled={balance < CARDS.boosterCost}
          aria-describedby={balance < CARDS.boosterCost ? 'booster-hint' : undefined}
        >
          Ouvrir un booster ({CARDS.boosterCost} jetons)
        </button>
        {balance < CARDS.boosterCost && <p id="booster-hint">{NOT_ENOUGH}</p>}
      </div>
      <p className={styles.live} role="status" aria-live="polite">
        {announcement}
      </p>
      {rooms.map((room) => {
        const cards = deck.filter((c) => c.roomId === room.id);
        const owned = cards.filter((c) => (collection[c.id] ?? 0) > 0).length;
        return (
          <section
            key={room.id}
            aria-labelledby={`cartes-${room.id}`}
            className={`${roomStyles.roomColor} ${styles.room}`}
            data-room={room.id}
          >
            <h2 id={`cartes-${room.id}`}>
              {room.title}{' '}
              <span className={styles.meta}>
                ({owned}/{cards.length})
              </span>
            </h2>
            <ul className={styles.grid}>
              {cards.map((card) => (
                <CardTile key={card.id} card={card} owned={collection[card.id] ?? 0} />
              ))}
            </ul>
            {jackpots.includes(room.id) && (
              <p className={styles.secret}>{secrets[room.id] ?? DEFAULT_SECRET}</p>
            )}
          </section>
        );
      })}
    </div>
  );
}
