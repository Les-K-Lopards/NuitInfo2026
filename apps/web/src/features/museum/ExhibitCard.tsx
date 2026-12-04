import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router';
import { getRoom } from '@mnemosyne/content';
import type { Exhibit } from '@mnemosyne/core/museum';
import { Button } from '../../design/Button';
import { PageHeading } from '../../design/PageHeading';
import { Tabs, type TabItem } from '../../design/Tabs';
import { Tag } from '../../design/Tag';
import { ExternalLink } from '../../design/ExternalLink';
import { VisuallyHidden } from '../../design/VisuallyHidden';
import { useSpeech } from '../../lib/speech';
import { useA11yStore } from '../a11y/store';
import { useCasinoStore } from '../casino/store';
import { EraTag } from './EraTag';
import styles from './ExhibitCard.module.css';
import { ExhibitIllustration } from './ExhibitIllustration';
import { ExhibitQuiz } from './ExhibitQuiz';
import { useVisitStore } from './visitStore';

export type ExhibitCardProps = Readonly<{
  exhibit: Exhibit;
  /** Niveau du titre : 1 quand le cartel est la page (`/oeuvres/:id`), 2 ou 3 dans un panneau (visite 3D, visite guidée). */
  headingLevel?: 1 | 2 | 3;
}>;

type TabId = 'resume' | 'histoire' | 'falc';
type SubHeadingTag = 'h2' | 'h3' | 'h4';

/** Texte lu à voix haute pour chaque onglet. */
export function spokenText(exhibit: Exhibit, tab: TabId): string {
  switch (tab) {
    case 'histoire':
      return `${exhibit.title}. ${exhibit.story}`;
    case 'falc':
      return `${exhibit.title}. ${exhibit.easyRead}`;
    default:
      return `${exhibit.title}. ${exhibit.summary} Pourquoi c’est important : ${exhibit.impact}`;
  }
}

/** Année, salle (lien), étiquette réel ou imaginé : ce qu'on lit juste sous le titre. */
function ExhibitMeta({ exhibit, quizPassed }: Readonly<{ exhibit: Exhibit; quizPassed: boolean }>) {
  const room = getRoom(exhibit.roomId);
  return (
    <p className={styles.meta}>
      <span className={styles.year}>
        <VisuallyHidden>Année </VisuallyHidden>
        {exhibit.year}
      </span>
      {room === undefined ? null : <Link to={`/salles/${room.id}`}>Salle {room.title}</Link>}
      <EraTag era={exhibit.era} />
      {exhibit.happyAccident ? (
        <Tag tone="accent" icon="🍀">
          Découverte par hasard
        </Tag>
      ) : null}
      {quizPassed ? (
        <Tag tone="success" icon="✔">
          Quiz réussi
        </Tag>
      ) : null}
    </p>
  );
}

function SourcesSection({ exhibit, level }: Readonly<{ exhibit: Exhibit; level: SubHeadingTag }>) {
  const Heading = level;
  const id = useId();
  return (
    <section aria-labelledby={id} className={styles.sources}>
      <Heading id={id} className={styles.subheading}>
        Sources
      </Heading>
      {exhibit.people.length > 0 ? <p>Avec : {exhibit.people.join(', ')}.</p> : null}
      {exhibit.era === 'future' ? (
        <p>Aucune : cette œuvre est imaginée par l’équipe du musée, sans source réelle.</p>
      ) : (
        <ul>
          {exhibit.sources.map((source) => (
            <li key={source.url}>
              <ExternalLink href={source.url}>{source.label}</ExternalLink>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const SUB_HEADING = { 1: 'h2', 2: 'h3', 3: 'h4' } as const;

/** Titre de l'œuvre ; au niveau 1, c'est le titre de la page (onglet du navigateur et focus à la navigation). */
function CardTitle({
  id,
  level,
  children,
}: Readonly<{ id: string; level: 1 | 2 | 3; children: string }>) {
  if (level === 1) {
    return (
      <PageHeading id={id} className={styles.title}>
        {children}
      </PageHeading>
    );
  }
  const Heading = `h${level}` as const;
  return (
    <Heading id={id} className={styles.title}>
      {children}
    </Heading>
  );
}

/** Cartel d'œuvre : titre, année, salle, réel ou imaginé, texte en trois versions, écoute, sources et quiz. */
export function ExhibitCard({ exhibit, headingLevel = 2 }: ExhibitCardProps) {
  const titleId = useId();
  const quizId = useId();
  const subLevel = SUB_HEADING[headingLevel];
  const QuizHeading = subLevel;
  const { easyReadByDefault, audio } = useA11yStore();
  const learn = useCasinoStore((state) => state.learn);
  const { stabilized, favorites, markVisited, stabilize, toggleFavorite } = useVisitStore();
  const speech = useSpeech();
  const [tab, setTab] = useState<TabId>(easyReadByDefault ? 'falc' : 'resume');
  const [gained, setGained] = useState(0);
  const isFavorite = favorites.includes(exhibit.id);
  const quizPassed = exhibit.quiz !== undefined && stabilized.includes(exhibit.id);

  useEffect(() => {
    if (markVisited(exhibit.id)) {
      learn({ kind: 'exhibit-read', targetId: exhibit.id }, exhibit.tags);
    }
    if (exhibit.quiz === undefined) {
      stabilize(exhibit.id);
    }
  }, [exhibit.id, exhibit.tags, exhibit.quiz, markVisited, stabilize, learn]);

  const onAnswer = (correct: boolean) => {
    if (correct && stabilize(exhibit.id)) {
      setGained(learn({ kind: 'quiz-passed', targetId: exhibit.id }, exhibit.tags));
    }
  };

  const tabs: TabItem[] = [
    {
      id: 'resume',
      label: 'Résumé',
      content: (
        <>
          <p>{exhibit.summary}</p>
          <p>
            <strong>Pourquoi c’est important : </strong>
            {exhibit.impact}
          </p>
        </>
      ),
    },
    {
      id: 'histoire',
      label: 'Histoire complète',
      content: <p className={styles.story}>{exhibit.story}</p>,
    },
    {
      id: 'falc',
      label: 'Facile à lire',
      content: <p className={styles.easyRead}>{exhibit.easyRead}</p>,
    },
  ];

  return (
    <article className={styles.card} aria-labelledby={titleId} data-era={exhibit.era}>
      <div className={styles.media}>
        <ExhibitIllustration
          exhibitId={exhibit.id}
          motif={exhibit.image.motif}
          alt={exhibit.image.alt}
        />
      </div>
      <div className={styles.body}>
        <CardTitle id={titleId} level={headingLevel}>
          {exhibit.title}
        </CardTitle>
        <ExhibitMeta exhibit={exhibit} quizPassed={quizPassed} />
        {exhibit.era === 'future' ? (
          <p className={styles.fiction}>
            Œuvre imaginée : ce récit est une fiction optimiste, ce n’est pas un fait réel.
          </p>
        ) : null}

        <Tabs
          label={`Texte de l’œuvre : ${exhibit.title}`}
          tabs={tabs}
          defaultTabId={tab}
          onChange={(id) => {
            speech.stop();
            setTab(id as TabId);
          }}
        />

        <div className={styles.actions}>
          {audio && speech.supported ? (
            <Button
              variant="secondary"
              icon={speech.speaking ? '⏹' : '🔊'}
              onClick={() =>
                speech.speaking ? speech.stop() : speech.speak(spokenText(exhibit, tab))
              }
            >
              {speech.speaking ? 'Arrêter la lecture' : 'Écouter le texte'}
            </Button>
          ) : null}
          <Button
            variant="secondary"
            aria-pressed={isFavorite}
            icon={isFavorite ? '★' : '☆'}
            onClick={() => toggleFavorite(exhibit.id)}
          >
            Favori
          </Button>
        </div>

        <SourcesSection exhibit={exhibit} level={subLevel} />

        {exhibit.quiz === undefined ? null : (
          <section aria-labelledby={quizId} className={styles.quizSection}>
            <QuizHeading id={quizId} className={styles.subheading}>
              Petit quiz
            </QuizHeading>
            <p className={styles.quizIntro}>
              Une question, sans limite de temps. Une bonne réponse rapporte des jetons, qui servent
              seulement à jouer au Casino du Temps (jamais d’argent réel).
            </p>
            <ExhibitQuiz
              key={exhibit.id}
              quiz={exhibit.quiz}
              onAnswer={onAnswer}
              rewardText={gained > 0 ? `Vous gagnez ${gained} jetons.` : undefined}
            />
          </section>
        )}
      </div>
    </article>
  );
}
