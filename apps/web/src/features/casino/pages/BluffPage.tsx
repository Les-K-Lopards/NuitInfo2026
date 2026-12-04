import { bluffs, exhibits } from '@mnemosyne/content';
import { PageHeading } from '../../../design';
import { Link } from 'react-router';
import { BluffGame } from '../components/BluffGame';
import { SoundToggle } from '../components/SoundToggle';

export default function BluffPage() {
  return (
    <section aria-labelledby="titre-page">
      <PageHeading id="titre-page">Vrai ou Bluff avec Fortuna</PageHeading>
      <p>
        Fortuna, la croupière du Casino du Temps, abat une carte : un vrai fait des archives 2006–2026, sourcé, ou un
        bluff habilement inventé. À vous de trancher, et de miser selon votre confiance. Prenez votre temps : aucune
        limite, aucune pression.
      </p>
      <SoundToggle />
      <BluffGame exhibits={exhibits} bluffs={bluffs} />
      <p>
        <Link to="/casino">Retour au Casino du Temps</Link>
      </p>
    </section>
  );
}
