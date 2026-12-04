import { getExhibit, getRoom } from '@mnemosyne/content';
import { useParams } from 'react-router';
import { ButtonLink } from '../../../design/Button';
import { PageHeading } from '../../../design/PageHeading';
import { Breadcrumb, HOME_CRUMB, MUSEUM_CRUMB } from '../Breadcrumb';
import { ExhibitCard } from '../ExhibitCard';
import styles from './pages.module.css';

/** Page d'une œuvre (`/oeuvres/:exhibitId`), lien profond utilisé par la Roue, la 3D et le MCP. */
export default function ExhibitPage() {
  const { exhibitId = '' } = useParams();
  const exhibit = getExhibit(exhibitId);

  if (exhibit === undefined) {
    return (
      <>
        <PageHeading>Œuvre introuvable</PageHeading>
        <p>Cette œuvre n’existe pas, ou son adresse est incomplète.</p>
        <p className={styles.actions}>
          <ButtonLink to="/recherche">Rechercher une œuvre</ButtonLink>
          <ButtonLink to="/salles" variant="secondary">
            Voir les salles du musée
          </ButtonLink>
        </p>
      </>
    );
  }

  const room = getRoom(exhibit.roomId);
  return (
    <>
      <Breadcrumb
        trail={
          room === undefined
            ? [HOME_CRUMB, MUSEUM_CRUMB]
            : [HOME_CRUMB, MUSEUM_CRUMB, { to: `/salles/${room.id}`, label: room.title }]
        }
        current={exhibit.title}
      />
      <ExhibitCard exhibit={exhibit} headingLevel={1} />
    </>
  );
}
