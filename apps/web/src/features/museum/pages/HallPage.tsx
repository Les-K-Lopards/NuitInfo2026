import { exhibitions, exhibits, rooms } from '@mnemosyne/content';
import { Link } from 'react-router';
import { ButtonLink } from '../../../design/Button';
import { Card } from '../../../design/Card';
import { PageHeading } from '../../../design/PageHeading';
import { countLabel, exhibitsOfRoom, roomIcon } from '../rooms';
import { memoryIndex, useVisitStore } from '../visitStore';
import styles from './HallPage.module.css';
import pageStyles from './pages.module.css';

const ENTRIES = [
  {
    to: '/salles',
    icon: '🚪',
    title: 'Visite libre',
    text: 'Flânez de salle en salle, à votre rythme, et stabilisez les souvenirs qui vous parlent.',
    action: 'Entrer dans les salles',
  },
  {
    to: '/casino/roue',
    icon: '🎡',
    title: 'Roue du Destin',
    text: 'Laissez la roue composer une visite faite pour vous. Les probabilités sont affichées, aucun argent réel.',
    action: 'Faire tourner la roue',
  },
  {
    to: '/visite-3d',
    icon: '🧊',
    title: 'Visite en 3D',
    text: 'Parcourez le bâtiment en trois dimensions. Une version 2D reste toujours disponible.',
    action: 'Ouvrir la visite 3D',
  },
] as const;

/** Hall d'accueil : le récit, les trois façons de visiter, l'indice de mémoire, les salles. */
export default function HallPage() {
  const stabilized = useVisitStore((state) => state.stabilized);
  const index = memoryIndex(stabilized, exhibits.length);
  const temporary = exhibitions.filter((exhibition) => exhibition.kind !== 'permanent');

  return (
    <>
      <PageHeading eyebrow="2006 → 2046" documentTitle="">
        Bienvenue au musée Mnémosyne
      </PageHeading>
      <div className={styles.story}>
        <p className={pageStyles.lead}>
          Une invite tapée au hasard dans une obscure IA, et nous voilà projetés en 2046. De retour
          en 2026, nos souvenirs du futur s’effacent peu à peu.
        </p>
        <p>
          Ce musée garde la mémoire des réussites de l’humanité, des inventions bien réelles de 2006
          à 2026 aux souvenirs d’un avenir que nous pouvons encore construire. Chaque œuvre comprise
          devient un souvenir stabilisé. Rien ne presse : prenez le temps qu’il vous faut.
        </p>
      </div>

      <section aria-labelledby="entrees" className={styles.section}>
        <h2 id="entrees">Trois façons de visiter</h2>
        <ul className={pageStyles.grid}>
          {ENTRIES.map((entry) => (
            <li key={entry.to}>
              <Card
                title={
                  <>
                    <span aria-hidden="true">{entry.icon} </span>
                    {entry.title}
                  </>
                }
                headingLevel={3}
                footer={<ButtonLink to={entry.to}>{entry.action}</ButtonLink>}
              >
                <p>{entry.text}</p>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="memoire" className={styles.memory}>
        <h2 id="memoire">Indice de mémoire</h2>
        <p>
          <strong className={styles.memoryValue}>{index} %</strong> des souvenirs stabilisés (
          {countLabel(stabilized.length, 'souvenir stabilisé', 'souvenirs stabilisés')} sur{' '}
          {exhibits.length}).
        </p>
        <div className={styles.meter} aria-hidden="true">
          <div className={styles.meterFill} style={{ width: `${index}%` }} />
        </div>
      </section>

      <section aria-labelledby="salles" className={styles.section}>
        <h2 id="salles">Les six salles</h2>
        <ul className={styles.rooms}>
          {rooms.map((room) => (
            <li key={room.id}>
              <Link to={`/salles/${room.id}`} className={styles.room}>
                <span aria-hidden="true" className={styles.roomIcon}>
                  {roomIcon(room)}
                </span>
                <span className={styles.roomTitle}>{room.title}</span>
                <span className={styles.roomMeta}>
                  {room.subtitle} · {countLabel(exhibitsOfRoom(exhibits, room.id).length)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {temporary.length > 0 ? (
        <section aria-labelledby="expositions" className={styles.section}>
          <h2 id="expositions">Expositions éphémères et collections insolites</h2>
          <ul>
            {temporary.map((exhibition) => (
              <li key={exhibition.id}>
                <Link to={`/expositions/${exhibition.id}`}>{exhibition.title}</Link> :{' '}
                {exhibition.description}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
