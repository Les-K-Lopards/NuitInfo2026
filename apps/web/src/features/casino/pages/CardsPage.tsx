import { exhibits, getCopy, rooms } from '@mnemosyne/content';
import { ChronoCards } from '../components/ChronoCards';
import { GameLayout } from '../components/GameLayout';

export default function CardsPage() {
  return (
    <GameLayout
      title="Cartes Chrono"
      intro="Chaque œuvre du musée est une carte à collectionner. Un booster, c’est un paquet de 3 cartes payé avec les jetons gagnés en visitant. Les chances de chaque rareté sont affichées. Une salle complète rapporte un jackpot et dévoile une œuvre secrète."
    >
      <ChronoCards rooms={rooms} exhibits={exhibits} secrets={getCopy('casino-secrets')} />
    </GameLayout>
  );
}
