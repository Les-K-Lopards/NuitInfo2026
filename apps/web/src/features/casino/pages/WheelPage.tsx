import { exhibits, rooms } from '@mnemosyne/content';
import { GameLayout } from '../components/GameLayout';
import { WheelOfFate } from '../components/WheelOfFate';

export default function WheelPage() {
  return (
    <GameLayout
      title="Roue du Destin"
      intro="Faites vos jeux : la roue choisit une salle, puis compose et raconte une visite pour vous. Les cases n’ont pas la même taille : elles suivent vos goûts, appris des œuvres que vous lisez, en laissant sa chance à chaque salle. Aucune mise n’est demandée."
    >
      <WheelOfFate rooms={rooms} exhibits={exhibits} />
    </GameLayout>
  );
}
