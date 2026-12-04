import { bluffs, exhibits } from '@mnemosyne/content';
import { BluffGame } from '../components/BluffGame';
import { GameLayout } from '../components/GameLayout';

export default function BluffPage() {
  return (
    <GameLayout
      title="Vrai ou Bluff avec Fortuna"
      intro="Fortuna, la croupière du casino, retourne une carte : un fait réel des années 2006 à 2026, avec ses sources, ou une invention. À vous de trancher, puis de miser selon votre confiance. Prenez votre temps : aucune limite, aucune pression."
    >
      <BluffGame exhibits={exhibits} bluffs={bluffs} />
    </GameLayout>
  );
}
