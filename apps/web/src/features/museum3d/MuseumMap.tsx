import { getRoom } from '@mnemosyne/content';
import type { Position } from './navigation';
import { GALLERY_WINGS as wings, WING_HALF_SIZE, wingAt } from './layout';
import styles from './gallery.module.css';

export function MuseumMap({ position }: Readonly<{ position: Position }>) {
  const wing = wingAt(position);
  const location = wing ? getRoom(wing)?.title : 'Nef centrale';
  return (
    <details>
      <summary>Plan du musée</summary>
      <figure className={styles.map}>
        <svg viewBox="-13 -31 26 42" role="img" aria-label="Plan des six salles, entrée en bas">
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
          <circle
            cx={position.x}
            cy={position.z}
            r=".85"
            stroke="currentColor"
            strokeWidth=".3"
            fill="gold"
          />
        </svg>
        <figcaption>Votre position · {location}</figcaption>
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
