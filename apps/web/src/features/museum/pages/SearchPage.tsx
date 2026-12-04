import { exhibits, rooms } from '@mnemosyne/content';
import { searchExhibits, type Era, type ExhibitQuery, type RoomId } from '@mnemosyne/core/museum';
import { useId, useState } from 'react';
import { useSearchParams } from 'react-router';
import { LiveRegion } from '../../../design/LiveRegion';
import { PageHeading } from '../../../design/PageHeading';
import { ExhibitTeaser } from '../ExhibitTeaser';
import { countLabel } from '../rooms';
import styles from './SearchPage.module.css';
import pageStyles from './pages.module.css';

const ERAS: Record<Era, string> = {
  archive: 'Faits réels (2006 à 2026)',
  future: 'Imaginées (2027 à 2046)',
};

function isRoomId(value: string): value is RoomId {
  return rooms.some((room) => room.id === value);
}

function isEra(value: string): value is Era {
  return value in ERAS;
}

/** Requête lue dans l'URL (partageable, et le bouton « précédent » fonctionne). */
export function queryFromParams(params: URLSearchParams): ExhibitQuery {
  const room = params.get('salle') ?? '';
  const era = params.get('ere') ?? '';
  return {
    text: params.get('q') ?? '',
    roomId: isRoomId(room) ? room : undefined,
    era: isEra(era) ? era : undefined,
  };
}

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  /** Le texte vit dans l'état local (saisie fluide) ; l'URL en garde une copie pour le partage. */
  const [text, setText] = useState(() => params.get('q') ?? '');
  const query = { ...queryFromParams(params), text };
  const results = searchExhibits(exhibits, query);
  const ids = { text: useId(), room: useId(), era: useId() };

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value === '') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setParams(next, { replace: true });
  };

  return (
    <>
      <PageHeading>Rechercher une œuvre</PageHeading>
      <p className={pageStyles.lead}>
        Tapez un mot, ou choisissez une salle et une époque. Les résultats changent pendant la
        saisie.
      </p>
      <div className={styles.filters}>
        <form
          role="search"
          aria-label="Rechercher dans les œuvres"
          onSubmit={(event) => event.preventDefault()}
          className={styles.form}
        >
          <div className={styles.field}>
            <label htmlFor={ids.text}>Mots-clés</label>
            <input
              id={ids.text}
              type="search"
              value={text}
              placeholder="Par exemple : vaccin, comète, robot"
              autoComplete="off"
              onChange={(event) => {
                setText(event.currentTarget.value);
                update('q', event.currentTarget.value);
              }}
            />
          </div>
          <div className={styles.field}>
            <label htmlFor={ids.room}>Salle</label>
            <select
              id={ids.room}
              value={query.roomId ?? ''}
              onChange={(event) => update('salle', event.currentTarget.value)}
            >
              <option value="">Toutes les salles</option>
              {rooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.title}
                </option>
              ))}
            </select>
          </div>
          <div className={styles.field}>
            <label htmlFor={ids.era}>Époque</label>
            <select
              id={ids.era}
              value={query.era ?? ''}
              onChange={(event) => update('ere', event.currentTarget.value)}
            >
              <option value="">Toutes les époques</option>
              {Object.entries(ERAS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </form>
      </div>
      <LiveRegion
        visible
        message={`${countLabel(results.length, 'œuvre trouvée', 'œuvres trouvées')}.`}
        className={styles.count}
      />
      <ul className={pageStyles.grid}>
        {results.map((exhibit) => (
          <li key={exhibit.id}>
            <ExhibitTeaser exhibit={exhibit} headingLevel={2} />
          </li>
        ))}
      </ul>
    </>
  );
}
