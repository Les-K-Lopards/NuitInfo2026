import type { CoffeeDrink } from '@k-lopards/litha-coffee-loader';
import { useId, type ChangeEvent } from 'react';
import { DRINK_LABELS, type SandboxConfig } from '../sandbox';
import styles from '../pages/CafePage.module.css';

interface SandboxControlsProps {
  config: SandboxConfig;
  onChange: (changes: Partial<SandboxConfig>) => void;
}

type TextKey = 'title' | 'message';
type ColorKey = 'primary' | 'coffee' | 'surface';
type FlagKey = 'indeterminate' | 'reducedMotion' | 'dismissible' | 'sound';

const TEXT_FIELDS: ReadonlyArray<{ key: TextKey; label: string; hint?: string }> = [
  { key: 'title', label: 'Titre de la modale' },
  { key: 'message', label: 'Message personnalisé', hint: 'Laissez vide pour les messages d’étape.' },
];

const COLOR_FIELDS: ReadonlyArray<{ key: ColorKey; label: string }> = [
  { key: 'primary', label: 'Carrosserie' },
  { key: 'coffee', label: 'Café' },
  { key: 'surface', label: 'Fond de la carte' },
];

const FLAG_FIELDS: ReadonlyArray<{ key: FlagKey; label: string }> = [
  { key: 'indeterminate', label: 'Mode indéterminé (durée inconnue)' },
  { key: 'reducedMotion', label: 'Aperçu « mouvement réduit »' },
  { key: 'dismissible', label: 'Refermable (Échap et bouton « Annuler »)' },
  { key: 'sound', label: 'Carillon à « Votre café est prêt ! » (son coupé par défaut)' },
];

const DRINKS = Object.keys(DRINK_LABELS) as CoffeeDrink[];

/** Formulaire du bac à sable : chaque changement met à jour l'aperçu et le code. */
export function SandboxControls({ config, onChange }: Readonly<SandboxControlsProps>) {
  const id = useId();
  const progressId = `${id}-progress`;

  return (
    <form className={styles.controls} onSubmit={(event) => event.preventDefault()}>
      <fieldset className={styles.fieldset}>
        <legend>Boisson</legend>
        <div className={styles.choices}>
          {DRINKS.map((drink) => (
            <label key={drink} className={styles.choice}>
              <input
                type="radio"
                name={`${id}-drink`}
                value={drink}
                checked={config.drink === drink}
                onChange={() => onChange({ drink })}
              />
              {DRINK_LABELS[drink]}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend>Progression</legend>
        {FLAG_FIELDS.slice(0, 1).map(({ key, label }) => (
          <Flag key={key} label={label} checked={config[key]} onToggle={(value) => onChange({ [key]: value })} />
        ))}
        <label htmlFor={progressId} className={styles.label}>
          Avancement : <output htmlFor={progressId}>{config.indeterminate ? '—' : `${config.progress} %`}</output>
        </label>
        <input
          id={progressId}
          className={styles.range}
          type="range"
          min={0}
          max={100}
          step={1}
          value={config.progress}
          disabled={config.indeterminate}
          onChange={(event: ChangeEvent<HTMLInputElement>) => onChange({ progress: Number(event.target.value) })}
        />
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend>Textes</legend>
        {TEXT_FIELDS.map(({ key, label, hint }) => (
          <div key={key} className={styles.field}>
            <label htmlFor={`${id}-${key}`} className={styles.label}>
              {label}
            </label>
            <input
              id={`${id}-${key}`}
              className={styles.input}
              type="text"
              maxLength={60}
              value={config[key]}
              aria-describedby={hint ? `${id}-${key}-hint` : undefined}
              onChange={(event) => onChange({ [key]: event.target.value })}
            />
            {hint ? (
              <p id={`${id}-${key}-hint`} className={styles.hint}>
                {hint}
              </p>
            ) : null}
          </div>
        ))}
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend>Couleurs</legend>
        <div className={styles.colors}>
          {COLOR_FIELDS.map(({ key, label }) => (
            <label key={key} className={styles.color}>
              <input type="color" value={config[key]} onChange={(event) => onChange({ [key]: event.target.value })} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend>Accessibilité</legend>
        {FLAG_FIELDS.slice(1).map(({ key, label }) => (
          <Flag key={key} label={label} checked={config[key]} onToggle={(value) => onChange({ [key]: value })} />
        ))}
      </fieldset>
    </form>
  );
}

interface FlagProps {
  label: string;
  checked: boolean;
  onToggle: (value: boolean) => void;
}

function Flag({ label, checked, onToggle }: Readonly<FlagProps>) {
  return (
    <label className={styles.choice}>
      <input type="checkbox" checked={checked} onChange={(event) => onToggle(event.target.checked)} />
      {label}
    </label>
  );
}
