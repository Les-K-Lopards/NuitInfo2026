import { getExhibit } from '@mnemosyne/content';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Button, ButtonLink } from '../../../design/Button';
import { LiveRegion } from '../../../design/LiveRegion';
import { PageHeading } from '../../../design/PageHeading';
import { useCasinoStore } from '../../casino/store';
import { ExhibitCard } from '../ExhibitCard';
import { countLabel, resolveExhibits } from '../rooms';
import styles from './TourPage.module.css';

export const MAX_TOUR_STOPS = 30;
const MAX_TITLE_LENGTH = 80;
const DEFAULT_TITLE = 'Ma visite';

/** Lit `?ids=a,b,c&titre=…` (paramètres non fiables : bornés, affichés comme du texte). */
export function parseTourParams(params: URLSearchParams): { ids: string[]; title: string } {
  const ids = (params.get('ids') ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter((id) => id.length > 0)
    .slice(0, MAX_TOUR_STOPS);
  const title = (params.get('titre') ?? '').trim().slice(0, MAX_TITLE_LENGTH);
  return { ids, title: title || DEFAULT_TITLE };
}

/** Lecteur de visite pas à pas (`/visite?ids=…`), utilisé par les visites guidées, la Roue et le MCP. */
export default function TourPage() {
  const [params] = useSearchParams();
  const { ids, title } = parseTourParams(params);
  const stops = resolveExhibits(ids, getExhibit);
  const stopIds = stops.map((stop) => stop.id).join(',');
  const setTour = useCasinoStore((state) => state.setTour);
  const learn = useCasinoStore((state) => state.learn);
  const [step, setStep] = useState(0);
  const current = stops[Math.min(step, stops.length - 1)];

  useEffect(() => {
    if (stopIds !== '') {
      setTour(stopIds.split(','));
    }
  }, [stopIds, setTour]);

  const reachedEnd = current !== undefined && stops.indexOf(current) === stops.length - 1;
  useEffect(() => {
    if (reachedEnd) {
      learn({ kind: 'tour-completed', targetId: stopIds });
    }
  }, [reachedEnd, stopIds, learn]);

  if (current === undefined) {
    return (
      <>
        <PageHeading eyebrow="Visite guidée">{title}</PageHeading>
        <p>Aucune des œuvres de cette visite n’a été trouvée. Le lien est peut-être incomplet.</p>
        <ButtonLink to="/visites">Choisir une visite guidée</ButtonLink>
      </>
    );
  }

  const position = stops.indexOf(current);
  const isLast = position === stops.length - 1;
  return (
    <>
      <PageHeading eyebrow={`Visite guidée · ${countLabel(stops.length)}`}>{title}</PageHeading>
      <nav aria-label="Étapes de la visite">
        <ol className={styles.steps}>
          {stops.map((stop, index) => (
            <li key={stop.id}>
              <button
                type="button"
                className={styles.step}
                aria-current={index === position ? 'step' : undefined}
                onClick={() => setStep(index)}
              >
                <span className={styles.stepNumber}>{index + 1}</span> {stop.title}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <LiveRegion message={`Étape ${position + 1} sur ${stops.length} : ${current.title}`} />
      <p className={styles.progress} aria-hidden="true">
        Étape {position + 1} sur {stops.length}
      </p>
      <ExhibitCard key={current.id} exhibit={current} headingLevel={2} />
      <div className={styles.controls}>
        <Button
          variant="secondary"
          disabled={position === 0}
          onClick={() => setStep(position - 1)}
          icon="←"
        >
          Œuvre précédente
        </Button>
        {isLast ? (
          <ButtonLink to="/visites" icon="✔">
            Terminer la visite
          </ButtonLink>
        ) : (
          <Button onClick={() => setStep(position + 1)} icon="→">
            Œuvre suivante
          </Button>
        )}
      </div>
    </>
  );
}
