import { getRoom } from '@mnemosyne/content';
import type { Exhibit } from '@mnemosyne/core/museum';
import { Link } from 'react-router';
import { Card, type HeadingLevel } from '../../design/Card';
import { EraTag } from './EraTag';
import { ExhibitIllustration } from './ExhibitIllustration';
import styles from './ExhibitTeaser.module.css';
import { useVisitStore } from './visitStore';

export type ExhibitTeaserProps = Readonly<{
  exhibit: Exhibit;
  headingLevel?: HeadingLevel;
  /** Masque le nom de la salle (inutile dans la page de la salle). */
  hideRoom?: boolean;
}>;

/** Vignette d'œuvre pour les listes : tout le titre est un lien vers le cartel. */
export function ExhibitTeaser({ exhibit, headingLevel = 3, hideRoom = false }: ExhibitTeaserProps) {
  const visited = useVisitStore((state) => state.visited.includes(exhibit.id));
  const stabilized = useVisitStore((state) => state.stabilized.includes(exhibit.id));
  const room = hideRoom ? undefined : getRoom(exhibit.roomId);
  let memory = 'Souvenir fragile';
  if (stabilized) {
    memory = 'Souvenir stabilisé';
  } else if (visited) {
    memory = 'Déjà visitée';
  }
  return (
    <Card
      interactive
      headingLevel={headingLevel}
      eyebrow={room === undefined ? String(exhibit.year) : `${exhibit.year} · ${room.title}`}
      title={
        <Link to={`/oeuvres/${exhibit.id}`} className={styles.link}>
          {exhibit.title}
        </Link>
      }
      media={
        <ExhibitIllustration
          exhibitId={exhibit.id}
          motif={exhibit.image.motif}
          alt=""
          fragile={!stabilized}
        />
      }
      footer={
        <>
          <EraTag era={exhibit.era} year={exhibit.year} />
          <span className={styles.memory}>{memory}</span>
        </>
      }
    >
      <p className={styles.summary}>{exhibit.summary}</p>
    </Card>
  );
}
