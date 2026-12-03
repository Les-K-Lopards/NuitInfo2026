import { exhibits, getRoom } from '@mnemosyne/content';
import { useParams } from 'react-router';
import { ButtonLink } from '../../../design/Button';
import { PageHeading } from '../../../design/PageHeading';
import { Breadcrumb, HALL_CRUMB, ROOMS_CRUMB } from '../Breadcrumb';
import { ExhibitTeaser } from '../ExhibitTeaser';
import { countLabel, exhibitsOfRoom, roomIcon } from '../rooms';
import styles from './pages.module.css';

export default function RoomPage() {
  const { roomId = '' } = useParams();
  const room = getRoom(roomId);

  if (room === undefined) {
    return (
      <>
        <PageHeading>Salle introuvable</PageHeading>
        <p>Cette salle n’existe pas (encore).</p>
        <ButtonLink to="/salles">Voir toutes les salles</ButtonLink>
      </>
    );
  }

  const items = exhibitsOfRoom(exhibits, room.id);
  return (
    <>
      <Breadcrumb trail={[HALL_CRUMB, ROOMS_CRUMB]} current={room.title} />
      <PageHeading
        eyebrow={`${roomIcon(room)} ${room.subtitle}`}
        documentTitle={`Salle ${room.title}`}
      >
        {room.title}
      </PageHeading>
      <p className={styles.lead}>{room.description}</p>
      <h2>{countLabel(items.length)}</h2>
      <ul className={styles.grid}>
        {items.map((exhibit) => (
          <li key={exhibit.id}>
            <ExhibitTeaser exhibit={exhibit} hideRoom />
          </li>
        ))}
      </ul>
    </>
  );
}
