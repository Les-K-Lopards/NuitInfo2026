import { tours } from '@mnemosyne/content';
import { tourLink } from '@mnemosyne/core/museum';
import { ButtonLink } from '../../../design/Button';
import { Card } from '../../../design/Card';
import { PageHeading } from '../../../design/PageHeading';
import { countLabel } from '../rooms';
import styles from './pages.module.css';

const AUDIENCES = {
  tous: 'Pour tous',
  enfants: 'Pour les enfants',
  experts: 'Pour les curieux experts',
} as const;

export default function ToursPage() {
  return (
    <>
      <PageHeading eyebrow="Pas à pas">Visites guidées</PageHeading>
      <p className={styles.lead}>
        Des parcours prêts à suivre, une œuvre après l’autre. Vous pouvez aussi laisser la Roue du
        Destin composer le vôtre.
      </p>
      <ul className={styles.grid}>
        {tours.map((tour) => (
          <li key={tour.id}>
            <Card
              title={tour.title}
              headingLevel={2}
              eyebrow={`${AUDIENCES[tour.audience]} · ${tour.durationMinutes} min · ${countLabel(tour.exhibitIds.length)}`}
              footer={<ButtonLink to={tourLink(tour)}>Commencer la visite</ButtonLink>}
            >
              <p>{tour.description}</p>
            </Card>
          </li>
        ))}
      </ul>
      <p className={styles.actions}>
        <ButtonLink to="/casino/roue" variant="secondary" icon="🎡">
          Composer ma visite avec la Roue du Destin
        </ButtonLink>
      </p>
    </>
  );
}
