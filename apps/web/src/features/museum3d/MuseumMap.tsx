import { getRoom } from '@mnemosyne/content';
import type { RoomId } from '@mnemosyne/core/museum';
import type { Position } from './navigation';
import styles from './gallery.module.css';

const wings: readonly { id: RoomId; x: number; z: number }[] = [
  { id: 'sante-vivant', x: -7.5, z: 0 },
  { id: 'climat-energie', x: 7.5, z: 0 },
  { id: 'espace', x: -7.5, z: -11 },
  { id: 'numerique-ia', x: 7.5, z: -11 },
  { id: 'societe-inclusion', x: -7.5, z: -22 },
  { id: 'cabinet-curiosites', x: 7.5, z: -22 },
];

export function MuseumMap({ position }: Readonly<{ position: Position }>) {
  const wing = wings.find(
    ({ x, z }) => Math.abs(position.x - x) <= 4.5 && Math.abs(position.z - z) <= 5,
  );
  const location = wing ? getRoom(wing.id)?.title : 'Nef centrale';
  return (
    <details>
      <summary>Plan du musée</summary>
      <figure className={styles.map}>
        <svg viewBox="-13 -31 26 42" role="img" aria-label="Plan des six salles, entrée en bas">
          <g fill="none" stroke="currentColor" strokeWidth=".15">
            <rect x="-3" y="-30" width="6" height="40" />
            {wings.map(({ id, x, z }, index) => (
              <g key={id}>
                <rect x={x - 4.5} y={z - 5} width="9" height="10" />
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
