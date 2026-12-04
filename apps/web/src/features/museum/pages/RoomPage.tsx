import { exhibits, getRoom, rooms } from '@mnemosyne/content';
import type { Room } from '@mnemosyne/core/museum';
import { Link, useParams } from 'react-router';
import { ButtonLink } from '../../../design/Button';
import { PageHeading } from '../../../design/PageHeading';
import { Breadcrumb, HOME_CRUMB, MUSEUM_CRUMB } from '../Breadcrumb';
import { ExhibitTeaser } from '../ExhibitTeaser';
import { exhibitsOfRoom, neighboursOf, roomSummary } from '../rooms';
import styles from './pages.module.css';
import roomStyles from './rooms.module.css';

/** Liens vers la salle précédente et la suivante, dans l'ordre du musée. */
function RoomNav({ previous, next }: Readonly<{ previous?: Room; next?: Room }>) {
  return (
    <nav aria-label="Autres salles" className={roomStyles.roomNav}>
      <ul>
        {previous === undefined ? null : (
          <li>
            <Link to={`/salles/${previous.id}`}>
              <span aria-hidden="true">←</span> Salle précédente : {previous.title}
            </Link>
          </li>
        )}
        {next === undefined ? null : (
          <li className={roomStyles.next}>
            <Link to={`/salles/${next.id}`}>
              Salle suivante : {next.title} <span aria-hidden="true">→</span>
            </Link>
          </li>
        )}
      </ul>
    </nav>
  );
}

export default function RoomPage() {
  const { roomId = '' } = useParams();
  const room = getRoom(roomId);

  if (room === undefined) {
    return (
      <>
        <PageHeading>Salle introuvable</PageHeading>
        <p>Cette salle n’existe pas. Le musée en compte {rooms.length}.</p>
        <ButtonLink to="/salles">Voir toutes les salles</ButtonLink>
      </>
    );
  }

  const items = exhibitsOfRoom(exhibits, room.id);
  const { position, previous, next } = neighboursOf(rooms, room.id);
  return (
    <>
      <Breadcrumb trail={[HOME_CRUMB, MUSEUM_CRUMB]} current={room.title} />
      <div className={`${roomStyles.roomColor} ${roomStyles.banner}`} data-room={room.id}>
        <p className={roomStyles.number}>
          Salle {position} sur {rooms.length}
        </p>
        <PageHeading className={roomStyles.bannerHeading} documentTitle={`Salle ${room.title}`}>
          {room.title}
        </PageHeading>
        <p className={roomStyles.bannerSubtitle}>{room.subtitle}</p>
        <p className={roomStyles.number}>{roomSummary(items)}</p>
      </div>
      <p className={styles.lead}>{room.description}</p>
      <section aria-labelledby="salle-oeuvres" className={styles.section}>
        <h2 id="salle-oeuvres">Les œuvres de la salle</h2>
        <p className={styles.note}>
          Rangées par année. L’étiquette « Fait réel » ou « Imaginé » indique s’il s’agit d’un fait
          sourcé ou d’une fiction.
        </p>
        <ul className={styles.grid}>
          {items.map((exhibit) => (
            <li key={exhibit.id}>
              <ExhibitTeaser exhibit={exhibit} hideRoom />
            </li>
          ))}
        </ul>
      </section>
      <RoomNav previous={previous} next={next} />
    </>
  );
}
