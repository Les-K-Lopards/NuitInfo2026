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
  experts: 'Pour les plus curieux',
} as const;

export default function ToursPage() {
  return (
    <>
      <PageHeading>Visites guidées</PageHeading>
      <p className={styles.lead}>
        Des parcours tout prêts : les œuvres vous sont montrées une par une, dans l’ordre. Prenez
        votre temps, il n’y a aucune limite de durée.
      </p>
      <ul className={styles.grid}>
        {tours.map((tour) => (
          <li key={tour.id}>
            <Card
              title={tour.title}
              headingLevel={2}
              eyebrow={`${AUDIENCES[tour.audience]} · environ ${tour.durationMinutes} min · ${countLabel(tour.exhibitIds.length)}`}
              footer={<ButtonLink to={tourLink(tour)}>Commencer la visite</ButtonLink>}
            >
              <p>{tour.description}</p>
            </Card>
          </li>
        ))}
      </ul>
      <section aria-labelledby="visites-hasard" className={styles.section}>
        <h2 id="visites-hasard">Une visite au hasard</h2>
        <p>La Roue du Destin, au Casino du Temps, tire quelques œuvres et en fait une visite.</p>
        <p className={styles.actions}>
          <ButtonLink to="/casino/roue" variant="secondary" icon="🎡">
            Tirer une visite avec la Roue
          </ButtonLink>
        </p>
      </section>
    </>
  );
}
