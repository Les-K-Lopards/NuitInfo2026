import { exhibits, getExhibit } from '@mnemosyne/content';
import { Button } from '../../../design/Button';
import { PageHeading } from '../../../design/PageHeading';
import { ExhibitTeaser } from '../ExhibitTeaser';
import { countLabel, resolveExhibits } from '../rooms';
import { memoryIndex, useVisitStore } from '../visitStore';
import styles from './pages.module.css';

/** Profil du visiteur : progression, œuvres favorites et déjà vues. Tout reste dans le navigateur. */
export default function ProfilePage() {
  const { visited, stabilized, favorites, reset } = useVisitStore();
  const index = memoryIndex(stabilized, exhibits.length);
  const favoriteExhibits = resolveExhibits(favorites, getExhibit);
  const seenExhibits = resolveExhibits(visited, getExhibit);

  return (
    <>
      <PageHeading>Mon profil de visiteur</PageHeading>
      <p className={styles.lead}>
        Ces informations restent dans votre navigateur : aucun compte, aucune donnée envoyée.
      </p>
      <section aria-labelledby="profil-memoire" className={styles.section}>
        <h2 id="profil-memoire">Ma progression</h2>
        <p>
          <strong className={styles.figure}>{index} %</strong> des œuvres comprises (
          {countLabel(stabilized.length, 'œuvre', 'œuvres')} sur {exhibits.length}).
        </p>
        <progress className={styles.progress} max={100} value={index} aria-label="Ma progression" />
        <p className={styles.note}>
          Une œuvre compte comme comprise quand vous réussissez son quiz, ou dès que vous la lisez
          si elle n’a pas de quiz.
        </p>
      </section>
      <section aria-labelledby="profil-favoris" className={styles.section}>
        <h2 id="profil-favoris">Mes favorites</h2>
        {favoriteExhibits.length === 0 ? (
          <p>
            Aucune favorite pour le moment. Utilisez le bouton « Favori » sur la page d’une œuvre.
          </p>
        ) : (
          <ul className={styles.grid}>
            {favoriteExhibits.map((exhibit) => (
              <li key={exhibit.id}>
                <ExhibitTeaser exhibit={exhibit} headingLevel={3} />
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="profil-vues" className={styles.section}>
        <h2 id="profil-vues">Œuvres déjà vues</h2>
        {seenExhibits.length === 0 ? (
          <p>Vous n’avez encore ouvert aucune œuvre.</p>
        ) : (
          <ul className={styles.grid}>
            {seenExhibits.map((exhibit) => (
              <li key={exhibit.id}>
                <ExhibitTeaser exhibit={exhibit} headingLevel={3} />
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className={styles.actions}>
        <Button variant="secondary" onClick={reset}>
          Effacer mon parcours
        </Button>
      </div>
    </>
  );
}
