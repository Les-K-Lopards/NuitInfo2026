import { exhibits, rooms } from '@mnemosyne/content';
import { Link } from 'react-router';
import { ButtonLink } from '../../../design/Button';
import { PageHeading } from '../../../design/PageHeading';
import { ACTIVITIES } from '../../activities/activities';
import { planOfMuseum } from '../museumPlan';
import { countLabel, exhibitsOfRoom } from '../rooms';
import styles from './HallPage.module.css';

const OTHER_WAYS = [
  {
    to: '/frise',
    label: 'La frise',
    text: 'toutes les œuvres dans l’ordre des années, de 2006 à 2046.',
  },
  {
    to: '/visites',
    label: 'Les visites guidées',
    text: 'des parcours tout prêts, selon le temps dont vous disposez.',
  },
  {
    to: '/recherche',
    label: 'La recherche',
    text: 'retrouver une œuvre par son nom, un thème ou une année.',
  },
] as const;

/** Accueil : ce qu'est le musée en une phrase, l'entrée en 3D, le plan des six salles. */
export default function HallPage() {
  const archives = exhibits.filter((exhibit) => exhibit.era === 'archive').length;
  const futures = exhibits.length - archives;
  const plan = planOfMuseum(rooms);

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <PageHeading eyebrow="Mnémosyne" documentTitle="" className={styles.heading}>
          Le musée des réussites de l’humanité, de 2006 à 2046
        </PageHeading>
        <p className={styles.lead}>
          {archives} réussites réelles de 2006 à 2026, chacune avec ses sources. Puis {futures}{' '}
          souvenirs d’un futur possible jusqu’en 2046 : de la fiction, toujours signalée comme
          telle.
        </p>
        <div className={styles.actions}>
          <ButtonLink to="/visite-3d" size="lg">
            Entrer dans le musée en 3D
          </ButtonLink>
          <ButtonLink to="/salles" size="lg" variant="secondary">
            Voir les six salles
          </ButtonLink>
        </div>
      </section>

      <section aria-labelledby="plan" className={styles.section}>
        <h2 id="plan">Plan du musée</h2>
        <p className={styles.intro}>
          Six salles autour de la nef centrale. Choisissez-en une pour voir ses œuvres, ou entrez
          dans la nef pour la parcourir en 3D.
        </p>
        <div className={styles.plan}>
          <ul className={styles.rooms}>
            {plan.map(({ room, number, row, side }) => (
              <li key={room.id} className={styles.cell} data-side={side} style={{ gridRow: row }}>
                <Link to={`/salles/${room.id}`} className={styles.room} data-room={room.id}>
                  <span className={styles.roomNumber}>Salle {number}</span>
                  <span className={styles.roomTitle}>{room.title}</span>
                  <span className={styles.roomMeta}>
                    {countLabel(exhibitsOfRoom(exhibits, room.id).length)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className={styles.nave}>
            <Link to="/visite-3d" className={styles.naveLink}>
              Nef centrale : visite en 3D
            </Link>
            <span className={styles.entrance} aria-hidden="true">
              Entrée
            </span>
          </div>
        </div>
      </section>

      <section aria-labelledby="autrement" className={styles.section}>
        <h2 id="autrement">Visiter autrement</h2>
        <ul className={styles.ways}>
          {OTHER_WAYS.map((way) => (
            <li key={way.to}>
              <Link to={way.to}>{way.label}</Link> : {way.text}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="activites" className={styles.section}>
        <h2 id="activites">Activités</h2>
        <ul className={styles.activities}>
          {ACTIVITIES.map((activity) => (
            <li key={activity.id} className={styles.activity}>
              <h3>
                <Link to={activity.to}>{activity.title}</Link>
              </h3>
              <p>{activity.summary}</p>
            </li>
          ))}
        </ul>
        <p>
          <Link to="/activites">Toutes les activités</Link>
        </p>
      </section>

      <section aria-labelledby="livre" className={styles.section}>
        <h2 id="livre">Livre d’or</h2>
        <p className={styles.intro}>
          Laissez au musée un souvenir du futur. Les assistants IA branchés sur le musée peuvent
          aussi en proposer ; chaque message passe par la modération avant d’être affiché.
        </p>
        <ButtonLink to="/livre-dor" variant="secondary">
          Ouvrir le livre d’or
        </ButtonLink>
      </section>
    </div>
  );
}
