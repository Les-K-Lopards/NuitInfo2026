import { Link } from 'react-router';
import { tourLink, type Exhibit, type Tour } from '@mnemosyne/core/museum';
import type { Narration } from '../narration';
import styles from './WheelOfFate.module.css';

interface TourResultProps {
  tour: Tour;
  exhibits: readonly Exhibit[];
  narration?: Narration;
}

/** La visite tirée par la roue : récit (IA ou gabarit), étapes et lien pour la commencer. */
export function TourResult({ tour, exhibits, narration }: Readonly<TourResultProps>) {
  const stops = tour.exhibitIds
    .map((id) => exhibits.find((e) => e.id === id))
    .filter((e): e is Exhibit => e !== undefined);
  return (
    <section className={styles.result} aria-labelledby="tour-result-title">
      <h2 id="tour-result-title">{tour.title}</h2>
      <p className={styles.meta}>
        {stops.length} œuvres · environ {tour.durationMinutes} minutes
      </p>
      {narration ? (
        <figure className={styles.narration}>
          <blockquote>
            <p>{narration.text}</p>
          </blockquote>
          <figcaption>
            {narration.source === 'ia' ? 'Récit composé par l’IA de Fortuna' : 'Récit du croupier (sans IA)'}
          </figcaption>
        </figure>
      ) : (
        <p className={styles.meta}>Fortuna compose le récit de votre visite…</p>
      )}
      <ol className={styles.stops}>
        {stops.map((exhibit) => (
          <li key={exhibit.id}>
            <Link to={`/oeuvres/${exhibit.id}`}>{exhibit.title}</Link> <span className={styles.year}>{exhibit.year}</span>
          </li>
        ))}
      </ol>
      <Link className={styles.cta} to={tourLink(tour)}>
        Commencer la visite
      </Link>
    </section>
  );
}
