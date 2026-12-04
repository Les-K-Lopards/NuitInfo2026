import { exhibitions, getExhibit } from '@mnemosyne/content';
import { useParams } from 'react-router';
import { ButtonLink } from '../../../design/Button';
import { PageHeading } from '../../../design/PageHeading';
import { ExhibitTeaser } from '../ExhibitTeaser';
import { countLabel, resolveExhibits } from '../rooms';
import styles from './pages.module.css';

const KINDS = {
  permanent: 'Exposition permanente',
  temporary: 'Exposition temporaire',
  curiosity: 'Collection insolite',
} as const;

export default function ExhibitionPage() {
  const { id = '' } = useParams();
  const exhibition = exhibitions.find((item) => item.id === id);

  if (exhibition === undefined) {
    return (
      <>
        <PageHeading>Exposition introuvable</PageHeading>
        <p>Cette exposition est terminée ou n’a pas encore ouvert.</p>
        <ButtonLink to="/salles">Voir les salles du musée</ButtonLink>
      </>
    );
  }

  const items = resolveExhibits(exhibition.exhibitIds, getExhibit);
  return (
    <>
      <PageHeading eyebrow={KINDS[exhibition.kind]}>{exhibition.title}</PageHeading>
      <p className={styles.lead}>{exhibition.description}</p>
      <h2>Les œuvres ({countLabel(items.length)})</h2>
      <ul className={styles.grid}>
        {items.map((exhibit) => (
          <li key={exhibit.id}>
            <ExhibitTeaser exhibit={exhibit} />
          </li>
        ))}
      </ul>
    </>
  );
}
