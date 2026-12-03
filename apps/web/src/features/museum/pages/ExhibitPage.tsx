import { getExhibit, getRoom } from '@mnemosyne/content';
import { Link, useParams } from 'react-router';
import { ButtonLink } from '../../../design/Button';
import { PageHeading } from '../../../design/PageHeading';
import { ExhibitCard } from '../ExhibitCard';
import styles from './pages.module.css';

/** Page d'une œuvre (`/oeuvres/:exhibitId`), lien profond utilisé par la Roue et le MCP. */
export default function ExhibitPage() {
  const { exhibitId = '' } = useParams();
  const exhibit = getExhibit(exhibitId);

  if (exhibit === undefined) {
    return (
      <>
        <PageHeading>Œuvre introuvable</PageHeading>
        <p>Ce souvenir s’est effacé, ou il n’a jamais existé. Il reste beaucoup d’autres œuvres à découvrir.</p>
        <p className={styles.actions}>
          <ButtonLink to="/recherche">Rechercher une œuvre</ButtonLink>
          <ButtonLink to="/salles" variant="secondary">
            Parcourir les salles
          </ButtonLink>
        </p>
      </>
    );
  }

  const room = getRoom(exhibit.roomId);
  return (
    <>
      <nav aria-label="Fil d’Ariane" className={styles.breadcrumb}>
        <ol>
          <li>
            <Link to="/">Hall</Link>
          </li>
          <li>
            <Link to="/salles">Salles</Link>
          </li>
          {room === undefined ? null : (
            <li>
              <Link to={`/salles/${room.id}`}>{room.title}</Link>
            </li>
          )}
          <li aria-current="page">{exhibit.title}</li>
        </ol>
      </nav>
      <ExhibitCard exhibit={exhibit} headingLevel={1} />
    </>
  );
}
