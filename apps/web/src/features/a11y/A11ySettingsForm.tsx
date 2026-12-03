import { useId } from 'react';
import { Button } from '../../design/Button';
import styles from './A11ySettingsForm.module.css';
import { MAX_TEXT_SCALE, MIN_TEXT_SCALE, stepTextScale, type A11yPreferences } from './preferences';

type BooleanPreference = Exclude<keyof A11yPreferences, 'textScale'>;

interface ToggleSpec {
  key: BooleanPreference;
  label: string;
  hint: string;
}

const TOGGLES: readonly ToggleSpec[] = [
  {
    key: 'highContrast',
    label: 'Contraste élevé',
    hint: 'Fond noir, texte blanc, accents jaunes et contours épais.',
  },
  {
    key: 'easyReading',
    label: 'Lecture facilitée',
    hint: 'Interlignage, espacement des lettres et des mots augmentés, lignes plus courtes.',
  },
  {
    key: 'reducedMotion',
    label: 'Animations réduites',
    hint: 'Coupe les animations, la roue s’arrête aussitôt.',
  },
  {
    key: 'easyReadByDefault',
    label: 'Textes faciles à lire (FALC) par défaut',
    hint: 'Les cartels s’ouvrent sur la version en phrases courtes et mots simples.',
  },
  {
    key: 'audio',
    label: 'Lecture audio des cartels',
    hint: 'Affiche un bouton « Écouter » (synthèse vocale de votre navigateur).',
  },
];

export type A11ySettingsFormProps = Readonly<{
  preferences: A11yPreferences;
  onChange: (patch: Partial<A11yPreferences>) => void;
  onReset: () => void;
}>;

const percent = (scale: number) => `${Math.round(scale * 100)} %`;

/** Réglages d'accessibilité : appliqués immédiatement et mémorisés dans le navigateur. */
export function A11ySettingsForm({ preferences, onChange, onReset }: A11ySettingsFormProps) {
  const baseId = useId();
  const scaleId = `${baseId}-scale`;
  return (
    <form className={styles.form} onSubmit={(event) => event.preventDefault()}>
      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Taille du texte</legend>
        <div className={styles.scale}>
          <Button
            variant="secondary"
            aria-describedby={scaleId}
            disabled={preferences.textScale <= MIN_TEXT_SCALE}
            onClick={() => onChange({ textScale: stepTextScale(preferences.textScale, -1) })}
          >
            <span aria-hidden="true">A−</span> Réduire
          </Button>
          <output id={scaleId} className={styles.scaleValue} aria-live="polite">
            {percent(preferences.textScale)}
          </output>
          <Button
            variant="secondary"
            aria-describedby={scaleId}
            disabled={preferences.textScale >= MAX_TEXT_SCALE}
            onClick={() => onChange({ textScale: stepTextScale(preferences.textScale, 1) })}
          >
            <span aria-hidden="true">A+</span> Agrandir
          </Button>
        </div>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Affichage et lecture</legend>
        <ul className={styles.toggles}>
          {TOGGLES.map((toggle) => {
            const inputId = `${baseId}-${toggle.key}`;
            return (
              <li key={toggle.key} className={styles.toggle}>
                <input
                  id={inputId}
                  type="checkbox"
                  className={styles.checkbox}
                  checked={preferences[toggle.key]}
                  aria-describedby={`${inputId}-hint`}
                  onChange={(event) => onChange({ [toggle.key]: event.currentTarget.checked })}
                />
                <label htmlFor={inputId} className={styles.label}>
                  {toggle.label}
                </label>
                <p id={`${inputId}-hint`} className={styles.hint}>
                  {toggle.hint}
                </p>
              </li>
            );
          })}
        </ul>
      </fieldset>

      <Button variant="ghost" onClick={onReset}>
        Revenir aux réglages par défaut
      </Button>
    </form>
  );
}
