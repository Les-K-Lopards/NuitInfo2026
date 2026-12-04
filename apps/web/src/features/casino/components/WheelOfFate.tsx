import { useEffect, useEffectEvent, useId, useMemo, useRef, useState } from 'react';
import { computeWheel, formatProbability, scoreRooms, spinWheel, type WheelSegment } from '@mnemosyne/core/casino';
import { planTour, type Exhibit, type Room, type Tour, type VisitorProfile } from '@mnemosyne/core/museum';
import { createRng } from '@mnemosyne/core/shared';
import { useCoffeeLoader } from '../../cafe/useCoffeeLoader';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { narrateTour, type Narration } from '../narration';
import { useCasinoSound } from '../sounds';
import { useCasinoStore } from '../store';
import { ProbabilityTable } from './ProbabilityTable';
import { RouletteWheel } from './RouletteWheel';
import { TourResult } from './TourResult';
import { WheelExplanation } from './WheelExplanation';
import styles from './WheelOfFate.module.css';

interface WheelOfFateProps {
  rooms: readonly Room[];
  exhibits: readonly Exhibit[];
  /** Injectable pour les tests (aucun appel réseau). */
  fetchImpl?: typeof fetch;
}

type Phase = 'idle' | 'spinning' | 'landed';

const DURATIONS = [10, 20, 30, 45] as const;
/** Durée de l'animation CSS (RouletteWheel.module.css) + marge : au-delà, la roue s'arrête d'office. */
export const SPIN_SAFETY_MS = 4_200 + 500;
/** Le loader café Litha n’apparaît que si le récit de l’IA tarde (pas de flash pour une réponse rapide). */
export const NARRATION_LOADER_DELAY_MS = 600;

/** Prochaine rotation : toujours vers l'avant, en finissant à l'angle tiré. */
export function nextRotation(current: number, target: number): number {
  return current - (current % 360) + 360 * 5 + (target % 360);
}

export function WheelOfFate({ rooms, exhibits, fetchImpl }: Readonly<WheelOfFateProps>) {
  const interests = useCasinoStore((s) => s.interests);
  const visited = useCasinoStore((s) => s.visited);
  const setTour = useCasinoStore((s) => s.setTour);
  const reducedMotion = useReducedMotion();
  const play = useCasinoSound();
  const loader = useCoffeeLoader({ context: 'casino' });
  const durationId = useId();

  const [minutes, setMinutes] = useState<number>(20);
  const [phase, setPhase] = useState<Phase>('idle');
  const [rotation, setRotation] = useState(0);
  const [spins, setSpins] = useState(0);
  const [selectedId, setSelectedId] = useState<string>();
  const [tour, setTourState] = useState<Tour>();
  const [narration, setNarration] = useState<Narration>();
  const [announcement, setAnnouncement] = useState('');
  /** Segment tiré en attente d'atterrissage : garantit un seul atterrissage par lancer. */
  const pending = useRef<WheelSegment | undefined>(undefined);
  /** Numéro de la dernière demande de récit : une réponse plus ancienne est ignorée. */
  const narrationRequest = useRef(0);

  /** « Visite à la roulette » : hasard pur, le profil est ignoré et toutes les salles ont la même chance. */
  const [pureChance, setPureChance] = useState(false);
  const profile = useMemo<VisitorProfile>(
    () => ({
      interests: pureChance ? {} : interests,
      visited: pureChance ? [] : visited,
      audience: 'tous',
      needs: { easyRead: false, audio: false, reducedMotion },
    }),
    [interests, visited, reducedMotion, pureChance],
  );
  const segments = useMemo(() => computeWheel(profile, exhibits), [profile, exhibits]);
  const scores = useMemo(() => scoreRooms(profile, exhibits), [profile, exhibits]);
  const labels = useMemo(() => Object.fromEntries(rooms.map((r) => [r.id, r.title])), [rooms]);
  const rows = segments.map((s) => ({
    id: s.roomId,
    label: labels[s.roomId] ?? s.roomId,
    probability: s.probability,
    reason: s.reason,
  }));

  const land = (segment: WheelSegment) => {
    const roomLabel = labels[segment.roomId] ?? segment.roomId;
    const planned = {
      ...planTour({ profile, minutes, interests: [segment.roomId], exhibits }, createRng()),
      title: `Visite sur mesure : ${roomLabel}`,
    };
    const request = ++narrationRequest.current;
    play('win');
    setPhase('landed');
    setSelectedId(segment.roomId);
    setTourState(planned);
    setTour(planned.exhibitIds);
    setAnnouncement(
      `La roue s’arrête sur ${roomLabel} (${formatProbability(segment.probability)} de chances). Votre visite de ${planned.durationMinutes} minutes est prête.`,
    );
    loader.run(() => narrateTour(planned, profile, exhibits, fetchImpl), { openDelay: NARRATION_LOADER_DELAY_MS }).then(
      (text) => {
        if (request === narrationRequest.current) {
          setNarration(text);
        }
      },
      () => undefined,
    );
  };

  const finishSpin = () => {
    const segment = pending.current;
    if (segment) {
      pending.current = undefined;
      land(segment);
    }
  };

  const onSafetyTimeout = useEffectEvent(finishSpin);
  useEffect(() => {
    if (phase !== 'spinning') {
      return undefined;
    }
    const timer = setTimeout(onSafetyTimeout, reducedMotion ? 0 : SPIN_SAFETY_MS);
    return () => clearTimeout(timer);
  }, [phase, reducedMotion]);

  /** Changer de mode invalide le tirage affiché : ses chances ne sont plus celles du tableau. */
  const changeMode = (pure: boolean) => {
    narrationRequest.current += 1;
    setPureChance(pure);
    setPhase('idle');
    setSelectedId(undefined);
    setTourState(undefined);
    setNarration(undefined);
    setAnnouncement(pure ? 'Visite à la roulette : toutes les salles ont la même chance.' : 'Roue personnalisée selon vos goûts.');
  };

  const spin = () => {
    const result = spinWheel(segments, createRng());
    play('tick');
    narrationRequest.current += 1;
    pending.current = result.segment;
    setSpins((n) => n + 1);
    setSelectedId(undefined);
    setTourState(undefined);
    setNarration(undefined);
    setRotation((current) => nextRotation(current, result.rotationDeg));
    if (reducedMotion) {
      finishSpin();
      return;
    }
    setPhase('spinning');
    setAnnouncement(`Lancer n° ${spins + 1} : rien ne va plus, la roue tourne…`);
  };

  return (
    <div className={styles.layout}>
      <div className={styles.controls}>
        <label htmlFor={durationId}>Durée de la visite</label>
        <select id={durationId} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
          {DURATIONS.map((d) => (
            <option key={d} value={d}>
              {d} minutes
            </option>
          ))}
        </select>
        <label className={styles.toggle}>
          <input
            type="checkbox"
            checked={pureChance}
            onChange={(e) => changeMode(e.target.checked)}
            disabled={phase === 'spinning'}
          />
          Visite à la roulette : hasard pur, toutes les salles à chances égales
        </label>
        <button type="button" className={styles.spin} onClick={spin} disabled={phase === 'spinning'}>
          {phase === 'spinning' ? 'Rien ne va plus…' : 'Faites vos jeux : lancer la roue'}
        </button>
      </div>
      <RouletteWheel slices={rows} rotationDeg={rotation} reducedMotion={reducedMotion} onSpinEnd={finishSpin} />
      <p className={styles.live} aria-live="polite" role="status">
        {announcement}
      </p>
      {tour && <TourResult tour={tour} exhibits={exhibits} narration={narration} />}
      <ProbabilityTable rows={rows} selectedId={selectedId} />
      <WheelExplanation scores={scores} labels={labels} />
    </div>
  );
}
