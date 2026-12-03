import { exhibits, getExhibit } from '@mnemosyne/content';
import {
  buildTimeline,
  LAST_ARCHIVE_YEAR,
  type Era,
  type TimelineEntry,
} from '@mnemosyne/core/museum';
import { Link } from 'react-router';
import { PageHeading } from '../../../design/PageHeading';
import { EraTag } from '../EraTag';
import styles from './TimelinePage.module.css';
import pageStyles from './pages.module.css';

const ERAS: readonly { era: Era; title: string; intro: string }[] = [
  {
    era: 'archive',
    title: `Archives 2006 – ${LAST_ARCHIVE_YEAR}`,
    intro: 'Des faits réels, chacun appuyé par au moins une source vérifiable.',
  },
  {
    era: 'future',
    title: `Souvenirs du futur ${LAST_ARCHIVE_YEAR + 1} – 2046`,
    intro:
      'Des fictions optimistes, imaginées pour donner envie de construire cet avenir. Ce ne sont pas des faits.',
  },
];

function YearEntry({ entry }: Readonly<{ entry: TimelineEntry }>) {
  return (
    <li className={styles.year} data-era={entry.era}>
      <h3 className={styles.yearTitle}>
        <span className={styles.dot} aria-hidden="true" />
        {entry.year}
      </h3>
      <ul className={styles.items}>
        {entry.exhibitIds.map((id) => {
          const exhibit = getExhibit(id);
          return exhibit === undefined ? null : (
            <li key={id}>
              <Link to={`/oeuvres/${id}`}>{exhibit.title}</Link>
              <span className={styles.summary}> {exhibit.summary}</span>
            </li>
          );
        })}
      </ul>
    </li>
  );
}

/** Frise 2006 → 2046 : une liste chronologique, découpée en deux ères clairement distinguées. */
export default function TimelinePage() {
  const timeline = buildTimeline(exhibits);
  return (
    <>
      <PageHeading eyebrow="2006 → 2046">Frise chronologique</PageHeading>
      <p className={pageStyles.lead}>
        Quarante ans d’inventions, de découvertes et d’aventures humaines. La ligne d’or sépare le
        passé vérifié des souvenirs du futur.
      </p>
      {ERAS.map(({ era, title, intro }) => {
        const entries = timeline.filter((entry) => entry.era === era);
        return (
          <section key={era} aria-labelledby={`ere-${era}`} className={styles.era} data-era={era}>
            <h2 id={`ere-${era}`} className={styles.eraTitle}>
              {title}
            </h2>
            <p>
              <EraTag
                era={era}
                year={era === 'archive' ? LAST_ARCHIVE_YEAR : LAST_ARCHIVE_YEAR + 1}
              />{' '}
              {intro}
            </p>
            {entries.length > 0 ? (
              <ol className={styles.years}>
                {entries.map((entry) => (
                  <YearEntry key={entry.year} entry={entry} />
                ))}
              </ol>
            ) : (
              <p>Aucune œuvre pour l’instant.</p>
            )}
          </section>
        );
      })}
    </>
  );
}
