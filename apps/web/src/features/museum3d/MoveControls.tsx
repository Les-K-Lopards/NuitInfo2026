import { Button } from '../../design';
import type { Action } from './navigation';
import styles from './gallery.module.css';

export interface MoveHandlers {
  press(action: Action): void;
  release(action: Action): void;
  step(action: Action): void;
}

const PAD: readonly { action: Action; label: string; symbol: string }[] = [
  { action: 'turnLeft', label: 'Tourner à gauche', symbol: '↺' },
  { action: 'forward', label: 'Avancer', symbol: '↑' },
  { action: 'turnRight', label: 'Tourner à droite', symbol: '↻' },
  { action: 'strafeLeft', label: 'Pas à gauche', symbol: '←' },
  { action: 'backward', label: 'Reculer', symbol: '↓' },
  { action: 'strafeRight', label: 'Pas à droite', symbol: '→' },
];

/**
 * Pavé de déplacement pour la souris, le doigt et le clavier : maintenir un bouton fait avancer
 * en continu, un simple clic fait un pas. Au clavier (Entrée, Espace), chaque activation fait un pas.
 */
export function MoveControls({ handlers }: Readonly<{ handlers: MoveHandlers }>) {
  return (
    <fieldset className={styles.controls}>
      <legend className={styles.legend}>Se déplacer</legend>
      <div className={styles.pad}>
        {PAD.map(({ action, label, symbol }) => (
          <Button
            key={action}
            variant="secondary"
            className={styles.move}
            icon={symbol}
            onPointerDown={(event) => {
              if (event.button !== 0) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              handlers.press(action);
            }}
            onPointerUp={() => handlers.release(action)}
            onPointerCancel={() => handlers.release(action)}
            onClick={(event) => {
              if (event.detail === 0) handlers.step(action);
            }}
            onContextMenu={(event) => event.preventDefault()}
          >
            {label}
          </Button>
        ))}
      </div>
    </fieldset>
  );
}
