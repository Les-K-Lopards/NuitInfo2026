import { getRoom } from '@mnemosyne/content';
import type { Exhibit } from '@mnemosyne/core/museum';
import { Link } from 'react-router';
import { Card, type HeadingLevel } from '../../design/Card';
import { EraTag } from './EraTag';
import { ExhibitIllustration } from './ExhibitIllustration';
import styles from './ExhibitTeaser.module.css';
import pageStyles from './pages/pages.module.css';
import { useVisitStore } from './visitStore';

export type ExhibitTeaserProps = Readonly<{
  exhibit: Exhibit;
  headingLevel?: HeadingLevel;
  /** Masque le nom de la salle (inutile dans la page de la salle). */
  hideRoom?: boolean;
}>;

/** Vignette d'œuvre pour les listes : année, titre (lien vers le cartel), étiquette réel ou imaginé. */
export function ExhibitTeaser({ exhibit, headingLevel = 3, hideRoom = false }: ExhibitTeaserProps) {
  const visited = useVisitStore((state) => state.visited.includes(exhibit.id));
  const room = hideRoom ? undefined : getRoom(exhibit.roomId);
  return (
    <Card
      interactive
      headingLevel={headingLevel}
      eyebrow={room === undefined ? String(exhibit.year) : `${exhibit.year} · ${room.title}`}
      title={
        <Link to={`/oeuvres/${exhibit.id}`} className={pageStyles.stretchedLink}>
          {exhibit.title}
        </Link>
      }
      media={<ExhibitIllustration exhibitId={exhibit.id} motif={exhibit.image.motif} alt="" />}
      footer={
        <>
          <EraTag era={exhibit.era} />
          {visited ? <span className={styles.seen}>Déjà vue</span> : null}
        </>
      }
    >
      <p className={styles.summary}>{exhibit.summary}</p>
    </Card>
  );
}
