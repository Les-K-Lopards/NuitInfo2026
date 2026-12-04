import { AVATARS, type Avatar } from '../storeData';
import { useCasinoStore } from '../store';
import styles from './BluffGame.module.css';

export const AVATAR_LABELS: Readonly<Record<Avatar, { icon: string; label: string }>> = {
  jeton: { icon: '🪙', label: 'Le Jeton, qui ne se dépense qu’en apprenant' },
  carte: { icon: '🃏', label: 'La Carte, qui collectionne les dates du futur' },
  de: { icon: '🎲', label: 'Le Dé, qui laisse sa chance au hasard' },
};

/** Avatar de joueur du casino, affiché à côté du solde. */
export function AvatarIcon() {
  const avatar = useCasinoStore((s) => s.avatar);
  return <span aria-hidden="true">{AVATAR_LABELS[avatar].icon} </span>;
}

export function AvatarPicker() {
  const avatar = useCasinoStore((s) => s.avatar);
  const setAvatar = useCasinoStore((s) => s.setAvatar);
  return (
    <fieldset className={styles.fieldset}>
      <legend>Votre avatar de joueur</legend>
      {AVATARS.map((value) => (
        <label key={value} className={styles.choice}>
          <input type="radio" name="avatar" value={value} checked={avatar === value} onChange={() => setAvatar(value)} />
          <span aria-hidden="true">{AVATAR_LABELS[value].icon}</span> {AVATAR_LABELS[value].label}
        </label>
      ))}
    </fieldset>
  );
}
