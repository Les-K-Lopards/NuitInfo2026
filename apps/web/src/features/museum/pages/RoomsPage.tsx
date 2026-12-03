import { exhibits, rooms } from '@mnemosyne/content';
import { Link } from 'react-router';
import { Card } from '../../../design/Card';
import { PageHeading } from '../../../design/PageHeading';
import { countLabel, exhibitsOfRoom, roomIcon } from '../rooms';
import styles from './pages.module.css';

export default function RoomsPage() {
  return (
    <>
      <PageHeading eyebrow="Visite libre">Les salles</PageHeading>
      <p className={styles.lead}>
        Six salles thématiques, des archives bien réelles aux souvenirs du futur.
      </p>
      <ul className={styles.grid}>
        {rooms.map((room) => (
          <li key={room.id}>
            <Card
              interactive
              eyebrow={countLabel(exhibitsOfRoom(exhibits, room.id).length)}
              title={
                <Link to={`/salles/${room.id}`}>
                  <span aria-hidden="true">{roomIcon(room)} </span>
                  {room.title}
                </Link>
              }
            >
              <p>
                <strong>{room.subtitle}.</strong> {room.description}
              </p>
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
