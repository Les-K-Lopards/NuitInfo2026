import { Link } from 'react-router';
import { ButtonLink } from '../../../design/Button';
import { PageHeading } from '../../../design/PageHeading';
import { ACTIVITIES } from '../activities';
import styles from './ActivitiesPage.module.css';

/** Rubrique « Activités » : ce qu'on fait dans chaque activité, en une phrase, et comment y entrer. */
export default function ActivitiesPage() {
  return (
    <div className={styles.page}>
      <PageHeading>Activités</PageHeading>
      <p className={styles.lead}>
        Trois façons de jouer avec les collections du musée. Rien à acheter, aucune limite de temps.
      </p>
      <ul className={styles.list}>
        {ACTIVITIES.map((activity) => (
          <li key={activity.id}>
            <section aria-labelledby={`activite-${activity.id}`} className={styles.activity}>
              <h2 id={`activite-${activity.id}`}>{activity.title}</h2>
              <p className={styles.summary}>{activity.summary}</p>
              {activity.parts === undefined ? null : (
                <ul className={styles.parts}>
                  {activity.parts.map((part) => (
                    <li key={part.to}>
                      <Link to={part.to}>{part.label}</Link> : {part.text}
                    </li>
                  ))}
                </ul>
              )}
              <ButtonLink to={activity.to} className={styles.action}>
                {activity.action}
              </ButtonLink>
            </section>
          </li>
        ))}
      </ul>
    </div>
  );
}
