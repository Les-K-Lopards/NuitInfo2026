import { getRoom } from '@mnemosyne/content';
import { facingLabel, type Pose } from './navigation';
import { GALLERY_WINGS as wings, WING_HALF_SIZE, locationName } from './layout';
import styles from './gallery.module.css';

/** Cône de vision du visiteur (65° d'ouverture), dessiné vers le haut du plan avant rotation. */
const VIEW_CONE = 'M0 0 L-2.3 -3.3 A4 4 0 0 1 2.3 -3.3 Z';

export function MuseumMap({ pose }: Readonly<{ pose: Pose }>) {
  const heading = (-pose.yaw * 180) / Math.PI;
  return (
    <details className={styles.mapBox} open>
      <summary>Plan du musée</summary>
      <figure className={styles.map}>
        <svg
          viewBox="-13 -31 26 42"
          role="img"
          aria-label="Plan des six salles, entrée en bas ; la flèche montre où vous regardez"
        >
          <g fill="none" stroke="currentColor" strokeWidth=".15">
            <rect x="-3" y="-30" width="6" height="40" />
            {wings.map(({ id, x, z }, index) => (
              <g key={id}>
                <rect
                  x={x - WING_HALF_SIZE.x}
                  y={z - WING_HALF_SIZE.z}
                  width={2 * WING_HALF_SIZE.x}
                  height={2 * WING_HALF_SIZE.z}
                />
                <text
                  x={x}
                  y={z + 0.7}
                  stroke="none"
                  fill="currentColor"
                  textAnchor="middle"
                  fontSize="2.4"
                >
                  {index + 1}
                </text>
              </g>
            ))}
          </g>
          <g data-testid="visitor" transform={`translate(${pose.x} ${pose.z}) rotate(${heading})`}>
            <path className={styles.cone} d={VIEW_CONE} />
            <circle className={styles.you} r=".85" />
          </g>
        </svg>
        <figcaption>
          Votre position · {locationName(pose)}, regard {facingLabel(pose.yaw)}
        </figcaption>
        <ol>
          {wings.map(({ id }) => (
            <li key={id}>{getRoom(id)?.title}</li>
          ))}
        </ol>
        <p>Au fond de la nef, la roulette est à gauche et le Café Litha à droite.</p>
      </figure>
    </details>
  );
}
