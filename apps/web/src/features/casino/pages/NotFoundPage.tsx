import { useState } from 'react';
import { PageHeading } from '../../../design';
import { Link } from 'react-router';
import { wheelArcs } from '@mnemosyne/core/casino';
import { RouletteWheel, type WheelSlice } from '../components/RouletteWheel';
import { useReducedMotion } from '../hooks/useReducedMotion';

/** Roulette des codes HTTP : quoi qu'il arrive, la bille tombe sur le 404. */
export const HTTP_SLICES: readonly WheelSlice[] = [
  { id: '404', label: '404', probability: 0.25 },
  { id: '200', label: '200', probability: 0.25 },
  { id: '418', label: '418', probability: 0.25 },
  { id: '301', label: '301', probability: 0.25 },
];

const arc = wheelArcs(HTTP_SLICES)[0];
/** Rotation qui amène le milieu de la case 404 sous le pointeur, après cinq tours. */
export const LANDING_ROTATION = 5 * 360 + 360 - (arc.startDeg + arc.endDeg) / 2;

export default function NotFoundPage() {
  const reducedMotion = useReducedMotion();
  const [spinEnded, setSpinEnded] = useState(false);
  const landed = reducedMotion || spinEnded;

  return (
    <section aria-labelledby="titre-page">
      <PageHeading id="titre-page">Rien ne va plus : 404</PageHeading>
      <RouletteWheel
        slices={HTTP_SLICES}
        rotationDeg={LANDING_ROTATION}
        reducedMotion={reducedMotion}
        spinOnMount
        onSpinEnd={() => setSpinEnded(true)}
      />
      <p role="status" aria-live="polite">
        {landed ? 'La bille s’arrête sur le 404 : cette page n’existe pas… ou pas encore.' : 'Les jeux sont faits…'}
      </p>
      <p>Même au Casino du Temps, la maison ne gagne pas toujours. Voici d’autres tables où tenter votre chance :</p>
      <ul>
        <li>
          <Link to="/">Retour au hall du musée</Link>
        </li>
        <li>
          <Link to="/casino/roue">Laisser la Roue du Destin choisir une visite</Link>
        </li>
        <li>
          <Link to="/recherche">Chercher une œuvre</Link>
        </li>
      </ul>
    </section>
  );
}
