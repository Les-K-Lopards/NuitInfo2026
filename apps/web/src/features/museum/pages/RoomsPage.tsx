import { exhibits, rooms } from '@mnemosyne/content';
import { LAST_ARCHIVE_YEAR, type Room } from '@mnemosyne/core/museum';
import { Link } from 'react-router';
import { Card } from '../../../design/Card';
import { PageHeading } from '../../../design/PageHeading';
import { exhibitsOfRoom, roomSummary } from '../rooms';
import styles from './pages.module.css';
import roomStyles from './rooms.module.css';

interface OtherWay {
  to: string;
  title: string;
  text: string;
}

const OTHER_WAYS: readonly OtherWay[] = [
  {
    to: '/visite-3d',
    title: 'La visite en 3D',
    text: 'Promenez-vous dans les salles comme dans un vrai musée, au clavier, à la souris ou au doigt.',
  },
  {
    to: '/frise',
    title: 'La frise 2006 → 2046',
    text: 'Toutes les œuvres rangées par année, du passé réel au futur imaginé.',
  },
  {
    to: '/visites',
    title: 'Les parcours guidés',
    text: 'Des visites toutes prêtes : les œuvres vous sont montrées une par une.',
  },
  {
    to: '/recherche',
    title: 'La recherche',
    text: 'Trouvez une œuvre par mot-clé, par salle ou par époque.',
  },
];

function RoomPanel({ room, number }: Readonly<{ room: Room; number: number }>) {
  return (
    <li className={`${roomStyles.roomColor} ${roomStyles.panel}`} data-room={room.id}>
      <p className={roomStyles.number}>Salle {number}</p>
      <h3 className={roomStyles.panelTitle}>
        <Link to={`/salles/${room.id}`} className={styles.stretchedLink}>
          {room.title}
        </Link>
      </h3>
      <p>{room.subtitle}</p>
      <p className={roomStyles.panelMeta}>{roomSummary(exhibitsOfRoom(exhibits, room.id))}</p>
    </li>
  );
}

/** « Le musée » : les six salles en panneaux de couleur, puis les autres façons de visiter. */
export default function RoomsPage() {
  const realCount = exhibits.filter((exhibit) => exhibit.era === 'archive').length;
  const imaginedCount = exhibits.length - realCount;
  return (
    <>
      <PageHeading>Le musée</PageHeading>
      <p className={styles.lead}>
        {realCount} réussites réelles et sourcées, de 2006 à {LAST_ARCHIVE_YEAR}, et {imaginedCount}{' '}
        réussites imaginées jusqu’en 2046, toujours signalées par l’étiquette « Imaginé ».
        Choisissez une salle pour commencer.
      </p>
      <section aria-labelledby="musee-salles" className={styles.section}>
        <h2 id="musee-salles">Les {rooms.length} salles</h2>
        <ul className={roomStyles.panels}>
          {rooms.map((room, index) => (
            <RoomPanel key={room.id} room={room} number={index + 1} />
          ))}
        </ul>
      </section>
      <section aria-labelledby="musee-autres" className={styles.section}>
        <h2 id="musee-autres">Autres façons de visiter</h2>
        <ul className={styles.grid}>
          {OTHER_WAYS.map((way) => (
            <li key={way.to}>
              <Card
                interactive
                headingLevel={3}
                title={
                  <Link to={way.to} className={styles.stretchedLink}>
                    {way.title}
                  </Link>
                }
              >
                <p>{way.text}</p>
              </Card>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
