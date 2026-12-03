import { useEffect, useId, useState } from 'react';
import { getRoom } from '@mnemosyne/content';
import type { Exhibit } from '@mnemosyne/core/museum';
import { Button } from '../../design/Button';
import { PageHeading } from '../../design/PageHeading';
import { Tabs, type TabItem } from '../../design/Tabs';
import { Tag } from '../../design/Tag';
import { VisuallyHidden } from '../../design/VisuallyHidden';
import { useSpeech } from '../../lib/speech';
import { useA11yStore } from '../a11y/store';
import { useCasinoStore } from '../casino/store';
import { EraTag } from './EraTag';
import styles from './ExhibitCard.module.css';
import { ExhibitIllustration } from './ExhibitIllustration';
import { ExhibitQuiz } from './ExhibitQuiz';
import { QUIZ_REWARD, READ_REWARD, useVisitStore } from './visitStore';

export type ExhibitCardProps = Readonly<{
  exhibit: Exhibit;
  /** Niveau du titre : 1 quand le cartel est la page (`/oeuvres/:id`), 2 ou 3 dans un panneau (visite 3D, visite guidée). */
  headingLevel?: 1 | 2 | 3;
}>;

type TabId = 'resume' | 'histoire' | 'falc' | 'sources';

/** Texte lu à voix haute pour chaque onglet. */
export function spokenText(exhibit: Exhibit, tab: TabId): string {
  switch (tab) {
    case 'histoire':
      return `${exhibit.title}. ${exhibit.story}`;
    case 'falc':
      return `${exhibit.title}. ${exhibit.easyRead}`;
    case 'sources':
      return `${exhibit.title}. Personnes : ${exhibit.people.join(', ') || 'non renseignées'}. Sources : ${exhibit.sources.map((source) => source.label).join(', ') || 'aucune, œuvre de fiction'}.`;
    default:
      return `${exhibit.title}. ${exhibit.summary} Pourquoi ça compte : ${exhibit.impact}`;
  }
}

function SourcesPanel({
  exhibit,
  subLevel,
}: Readonly<{ exhibit: Exhibit; subLevel: 'h2' | 'h3' | 'h4' }>) {
  const SubHeading = subLevel;
  return (
    <>
      <SubHeading className={styles.subheading}>Personnes et collectifs</SubHeading>
      {exhibit.people.length > 0 ? (
        <ul>
          {exhibit.people.map((person) => (
            <li key={person}>{person}</li>
          ))}
        </ul>
      ) : (
        <p>Aucune personne nommée.</p>
      )}
      <SubHeading className={styles.subheading}>Sources</SubHeading>
      {exhibit.era === 'future' ? (
        <p>
          Souvenir du futur : ce récit est une fiction optimiste imaginée par l’équipe, sans source
          réelle.
        </p>
      ) : (
        <ul>
          {exhibit.sources.map((source) => (
            <li key={source.url}>
              <a href={source.url} target="_blank" rel="noopener noreferrer">
                {source.label}
                <VisuallyHidden> (nouvel onglet)</VisuallyHidden>
              </a>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function ExhibitTags({ exhibit, stabilized }: Readonly<{ exhibit: Exhibit; stabilized: boolean }>) {
  const room = getRoom(exhibit.roomId);
  return (
    <p className={styles.tags}>
      <EraTag era={exhibit.era} year={exhibit.year} />
      {room === undefined ? null : <Tag>{room.title}</Tag>}
      {exhibit.happyAccident ? (
        <Tag tone="accent" icon="🍀">
          Hasard heureux
        </Tag>
      ) : null}
      {stabilized ? (
        <Tag tone="success" icon="✔">
          Souvenir stabilisé
        </Tag>
      ) : (
        <Tag icon="〰">Souvenir fragile</Tag>
      )}
    </p>
  );
}

const SUB_HEADING = { 1: 'h2', 2: 'h3', 3: 'h4' } as const;

/** Titre de l'œuvre ; au niveau 1, c'est le titre de la page (onglet du navigateur et focus à la navigation). */
function CardTitle({ id, level, children }: Readonly<{ id: string; level: 1 | 2 | 3; children: string }>) {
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

/** Cartel d'œuvre accessible : résumé, histoire, FALC, sources, lecture audio et quiz qui rapporte des jetons. */
export function ExhibitCard({ exhibit, headingLevel = 2 }: ExhibitCardProps) {
  const titleId = useId();
  const subLevel = SUB_HEADING[headingLevel];
  const { easyReadByDefault, audio } = useA11yStore();
  const earn = useCasinoStore((state) => state.earn);
  const { stabilized, favorites, markVisited, stabilize, toggleFavorite } = useVisitStore();
  const speech = useSpeech();
  const [tab, setTab] = useState<TabId>(easyReadByDefault ? 'falc' : 'resume');
  const isStabilized = stabilized.includes(exhibit.id);
  const isFavorite = favorites.includes(exhibit.id);

  useEffect(() => {
    if (markVisited(exhibit.id)) {
      earn(READ_REWARD, `Œuvre découverte : ${exhibit.title}`);
    }
    if (exhibit.quiz === undefined) {
      stabilize(exhibit.id);
    }
  }, [exhibit.id, exhibit.title, exhibit.quiz, markVisited, stabilize, earn]);

  const onAnswer = (correct: boolean) => {
    if (correct && stabilize(exhibit.id)) {
      earn(QUIZ_REWARD, `Quiz réussi : ${exhibit.title}`);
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
            <strong>Pourquoi ça compte : </strong>
            {exhibit.impact}
          </p>
        </>
      ),
    },
    { id: 'histoire', label: 'Histoire', content: <p className={styles.story}>{exhibit.story}</p> },
    {
      id: 'falc',
      label: 'Facile à lire',
      content: <p className={styles.easyRead}>{exhibit.easyRead}</p>,
    },
    {
      id: 'sources',
      label: 'Personnes et sources',
      content: <SourcesPanel exhibit={exhibit} subLevel={subLevel} />,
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
        <ExhibitTags exhibit={exhibit} stabilized={isStabilized} />
        <CardTitle id={titleId} level={headingLevel}>
          {exhibit.title}
        </CardTitle>
        {exhibit.era === 'future' ? (
          <p className={styles.fiction}>
            Souvenir du futur : ce récit est imaginé (fiction optimiste), ce n’est pas un fait réel.
          </p>
        ) : null}

        <div className={styles.actions}>
          {audio && speech.supported ? (
            <Button
              variant="secondary"
              icon={speech.speaking ? '⏹' : '🔊'}
              onClick={() =>
                speech.speaking ? speech.stop() : speech.speak(spokenText(exhibit, tab))
              }
            >
              {speech.speaking ? 'Arrêter la lecture' : 'Écouter le cartel'}
            </Button>
          ) : null}
          <Button
            variant="ghost"
            aria-pressed={isFavorite}
            icon={isFavorite ? '★' : '☆'}
            onClick={() => toggleFavorite(exhibit.id)}
          >
            Favori
          </Button>
        </div>

        <Tabs
          label={`Cartel : ${exhibit.title}`}
          tabs={tabs}
          defaultTabId={tab}
          onChange={(id) => {
            speech.stop();
            setTab(id as TabId);
          }}
        />

        {exhibit.quiz === undefined ? null : (
          <section className={styles.quizSection} aria-label={`Quiz : ${exhibit.title}`}>
            <p className={styles.quizTitle}>
              <span aria-hidden="true">🎲 </span>Stabilisez ce souvenir : répondez au quiz
            </p>
            <ExhibitQuiz
              key={exhibit.id}
              quiz={exhibit.quiz}
              onAnswer={onAnswer}
              rewardText={
                isStabilized
                  ? 'Souvenir déjà stabilisé.'
                  : `+${QUIZ_REWARD} jetons de mémoire, souvenir stabilisé.`
              }
            />
          </section>
        )}
      </div>
    </article>
  );
}
