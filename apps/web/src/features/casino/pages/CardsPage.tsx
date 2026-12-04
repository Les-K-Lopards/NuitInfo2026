import { exhibits, getCopy, rooms } from '@mnemosyne/content';
import { PageHeading } from '../../../design';
import { Link } from 'react-router';
import { ChronoCards } from '../components/ChronoCards';
import { SoundToggle } from '../components/SoundToggle';

export default function CardsPage() {
  return (
    <section aria-labelledby="titre-page">
      <PageHeading id="titre-page">Cartes Chrono</PageHeading>
      <p>
        Chaque œuvre du musée est une carte à collectionner. Un booster de 3 cartes coûte quelques jetons, gagnés en
        apprenant. Les taux d’apparition sont affichés et exacts. Complétez une salle : jackpot, et une œuvre secrète se
        dévoile.
      </p>
      <SoundToggle />
      <ChronoCards rooms={rooms} exhibits={exhibits} secrets={getCopy('casino-secrets')} />
      <p>
        <Link to="/casino">Retour au Casino du Temps</Link>
      </p>
    </section>
  );
}
