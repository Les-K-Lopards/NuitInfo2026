import { exhibits, getExhibit } from '@mnemosyne/content';
import { Button } from '../../../design/Button';
import { PageHeading } from '../../../design/PageHeading';
import { ExhibitTeaser } from '../ExhibitTeaser';
import { countLabel, resolveExhibits } from '../rooms';
import { memoryIndex, useVisitStore } from '../visitStore';
import styles from './pages.module.css';

/** Profil du visiteur : indice de mémoire, œuvres favorites et déjà vues. Tout reste dans le navigateur. */
export default function ProfilePage() {
  const { visited, stabilized, favorites, reset } = useVisitStore();
  const index = memoryIndex(stabilized, exhibits.length);
  const favoriteExhibits = resolveExhibits(favorites, getExhibit);
  const seenExhibits = resolveExhibits(visited, getExhibit);

  return (
    <>
      <PageHeading eyebrow="Mon parcours">Mon profil de visiteur</PageHeading>
      <p className={styles.lead}>
        Ces informations restent dans votre navigateur : aucun compte, aucune donnée envoyée.
      </p>
      <section aria-labelledby="profil-memoire">
        <h2 id="profil-memoire">Indice de mémoire</h2>
        <p>
          <strong>{index} %</strong> de vos souvenirs du futur sont stabilisés (
          {countLabel(stabilized.length, 'œuvre comprise', 'œuvres comprises')} sur {exhibits.length}).
        </p>
        <progress max={100} value={index} aria-label="Indice de mémoire" />
      </section>
      <section aria-labelledby="profil-favoris">
        <h2 id="profil-favoris">Mes favorites</h2>
        {favoriteExhibits.length === 0 ? (
          <p>Aucune favorite pour le moment. Utilisez « Ajouter aux favorites » sur un cartel.</p>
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
      <section aria-labelledby="profil-vues">
        <h2 id="profil-vues">Œuvres déjà visitées</h2>
        {seenExhibits.length === 0 ? (
          <p>Vous n’avez encore ouvert aucun cartel.</p>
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
