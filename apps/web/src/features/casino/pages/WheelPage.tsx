import { exhibits, rooms } from '@mnemosyne/content';
import { PageHeading } from '../../../design';
import { Link } from 'react-router';
import { WheelOfFate } from '../components/WheelOfFate';
import { SoundToggle } from '../components/SoundToggle';

export default function WheelPage() {
  return (
    <section aria-labelledby="titre-page">
      <PageHeading id="titre-page">Roue du Destin</PageHeading>
      <p>
        Faites vos jeux : la roue choisit une salle, puis compose et raconte une visite sur mesure. Ses cases ne sont pas
        égales : elles suivent vos goûts, appris des œuvres que vous lisez, tout en laissant sa chance à chaque salle.
        Aucune mise n’est demandée.
      </p>
      <SoundToggle />
      <WheelOfFate rooms={rooms} exhibits={exhibits} />
      <p>
        <Link to="/casino">Retour au Casino du Temps</Link>
      </p>
    </section>
  );
}
