import { buttonClassName } from '../../../design/Button';
import { useCasinoStore } from '../store';

/** Interrupteur des sons du casino (coupés par défaut) : l'état est porté par aria-pressed. */
export function SoundToggle() {
  const sound = useCasinoStore((s) => s.sound);
  const toggleSound = useCasinoStore((s) => s.toggleSound);
  return (
    <button type="button" className={buttonClassName('secondary')} aria-pressed={sound} onClick={toggleSound}>
      <span aria-hidden="true">{sound ? '🔊' : '🔇'}</span>
      Sons du casino
    </button>
  );
}
