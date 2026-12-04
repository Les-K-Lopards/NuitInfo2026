import { wheelArcs, type WheelArc } from '@mnemosyne/core/casino';
import styles from './RouletteWheel.module.css';

export interface WheelSlice {
  id: string;
  label: string;
  probability: number;
}

interface RouletteWheelProps {
  slices: readonly WheelSlice[];
  /** Rotation cumulée de la roue, en degrés (sens horaire). */
  rotationDeg: number;
  /** Sans animation : la roue se place directement sur le résultat. */
  reducedMotion: boolean;
  /** Tourne dès l'affichage, de 0° jusqu'à `rotationDeg` (animation CSS d'entrée). */
  spinOnMount?: boolean;
  onSpinEnd?: () => void;
}

function rotorClass(reducedMotion: boolean, spinOnMount: boolean): string {
  if (reducedMotion) {
    return styles.still;
  }
  return spinOnMount ? styles.spinIn : styles.spinning;
}

const RADIUS = 100;
const LABEL_RADIUS = 60;
/** Au-delà, le nom passe sur deux lignes pour tenir dans sa case. */
const MAX_LINE_CHARS = 12;
const LINE_HEIGHT = 10;
/** En dessous de cet angle, la case est trop étroite pour afficher son nom (le tableau le donne). */
const MIN_LABEL_SPAN = 28;

function point(angleDeg: number, radius: number): string {
  const rad = (angleDeg * Math.PI) / 180;
  return `${(radius * Math.sin(rad)).toFixed(3)} ${(-radius * Math.cos(rad)).toFixed(3)}`;
}

/** Chemin SVG d'une part de roue, angles mesurés depuis le haut dans le sens horaire. */
export function slicePath({ startDeg, endDeg }: WheelArc, radius = RADIUS): string {
  const span = endDeg - startDeg;
  if (span >= 359.999) {
    return `M 0 ${-radius} A ${radius} ${radius} 0 1 1 0 ${radius} A ${radius} ${radius} 0 1 1 0 ${-radius} Z`;
  }
  const largeArc = span > 180 ? 1 : 0;
  return `M 0 0 L ${point(startDeg, radius)} A ${radius} ${radius} 0 ${largeArc} 1 ${point(endDeg, radius)} Z`;
}

/** Coupe un nom de salle en deux lignes équilibrées, à l'espace la plus proche du milieu. */
export function splitLabel(label: string, maxChars = MAX_LINE_CHARS): string[] {
  if (label.length <= maxChars) {
    return [label];
  }
  const middle = label.length / 2;
  let cut = -1;
  for (let i = 0; i < label.length; i += 1) {
    if (label[i] === ' ' && (cut < 0 || Math.abs(i - middle) < Math.abs(cut - middle))) {
      cut = i;
    }
  }
  return cut < 0 ? [label] : [label.slice(0, cut), label.slice(cut + 1)];
}

/** Étiquette posée le long du rayon (du moyeu vers le bord), retournée si besoin pour rester lisible. */
function labelTransform(arc: WheelArc): string {
  const midDeg = (arc.startDeg + arc.endDeg) / 2;
  const mid = (midDeg * Math.PI) / 180;
  const x = (LABEL_RADIUS * Math.sin(mid)).toFixed(3);
  const y = (-LABEL_RADIUS * Math.cos(mid)).toFixed(3);
  const angle = midDeg < 180 ? midDeg - 90 : midDeg + 90;
  return `translate(${x} ${y}) rotate(${angle.toFixed(3)})`;
}

export function RouletteWheel({
  slices,
  rotationDeg,
  reducedMotion,
  spinOnMount = false,
  onSpinEnd,
}: Readonly<RouletteWheelProps>) {
  const arcs = wheelArcs(slices);
  return (
    <div className={styles.frame}>
      <svg
        className={styles.wheel}
        viewBox="-110 -110 220 220"
        aria-hidden="true"
        focusable="false"
      >
        <g
          className={rotorClass(reducedMotion, spinOnMount)}
          style={{ transform: `rotate(${rotationDeg}deg)` }}
          onTransitionEnd={onSpinEnd}
          onAnimationEnd={onSpinEnd}
          data-testid="wheel-rotor"
        >
          {slices.map((slice, i) => {
            const arc = arcs[i];
            const lines = splitLabel(slice.label);
            const tone = i % 2 === 0 ? styles.gold : styles.night;
            return (
              <g key={slice.id} className={tone} data-room={slice.id}>
                <path d={slicePath(arc)} className={styles.slice} />
                {arc.endDeg - arc.startDeg >= MIN_LABEL_SPAN && (
                  <text
                    transform={labelTransform(arc)}
                    className={styles.label}
                    textAnchor="middle"
                    dominantBaseline="middle"
                  >
                    {lines.map((line, index) => (
                      <tspan key={line} x="0" y={(index - (lines.length - 1) / 2) * LINE_HEIGHT}>
                        {line}
                      </tspan>
                    ))}
                  </text>
                )}
              </g>
            );
          })}
        </g>
        <circle r="14" className={styles.hub} />
        <path d="M -9 -112 L 9 -112 L 0 -92 Z" className={styles.pointer} />
      </svg>
    </div>
  );
}
