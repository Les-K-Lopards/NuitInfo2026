import { Link } from 'react-router';
import { PageHeading } from '../../../design';
import { CHIP_LIMITS, LEARNING_REWARDS, type ChipEvent, type LearningKind } from '@mnemosyne/core/casino';
import { AvatarIcon, AvatarPicker } from '../components/AvatarPicker';
import { SoundToggle } from '../components/SoundToggle';
import { useCasinoStore } from '../store';
import styles from './CasinoPage.module.css';

const REWARD_LABELS: Readonly<Record<LearningKind, string>> = {
  'exhibit-read': 'Lire une œuvre jusqu’au bout',
  'quiz-passed': 'Réussir le quiz d’une œuvre',
  'tour-completed': 'Terminer une visite',
  'bluff-spotted': 'Démasquer un bluff',
};

const TABLES = [
  {
    to: '/casino/roue',
    title: 'Roue du Destin',
    text: 'La roue choisit une salle selon vos goûts et compose une visite pour vous. Gratuit.',
  },
  {
    to: '/casino/vrai-ou-bluff',
    title: 'Vrai ou Bluff avec Fortuna',
    text: 'Fait réel ou invention de Fortuna, la croupière ? Misez selon votre confiance.',
  },
  {
    to: '/casino/cartes',
    title: 'Cartes Chrono',
    text: 'Ouvrez des paquets de cartes d’œuvres et complétez chaque salle. Les chances sont affichées.',
  },
] as const;

const EVENT_LABELS = { earn: 'Gain', bonus: 'Bonus', payout: 'Gain au jeu', bet: 'Mise perdue' } as const;

/** Clés stables et uniques, même pour deux mouvements identiques dans la même milliseconde. */
export function keyedEvents(events: readonly ChipEvent[]): { event: ChipEvent; key: string }[] {
  const occurrences = new Map<string, number>();
  return events.map((event) => {
    const base = `${event.at}-${event.type}-${event.reason}-${event.amount}`;
    const n = (occurrences.get(base) ?? 0) + 1;
    occurrences.set(base, n);
    return { event, key: `${base}-${n}` };
  });
}

export default function CasinoPage() {
  const balance = useCasinoStore((s) => s.balance);
  const vip = useCasinoStore((s) => s.vip);
  const events = useCasinoStore((s) => s.events);
  const secretCodes = useCasinoStore((s) => s.secretCodes);
  const toggleSecretCodes = useCasinoStore((s) => s.toggleSecretCodes);
  const recent = keyedEvents(events).slice(-5).reverse();
  return (
    <section aria-labelledby="titre-page" className={styles.page}>
      <PageHeading id="titre-page">Casino du Temps</PageHeading>
      <p className={styles.lead}>
        Trois jeux pour découvrir les œuvres autrement. On y mise des jetons gagnés en visitant le musée : ils ne
        s’achètent pas et ne valent rien. Toutes les chances sont affichées.
      </p>
      <div className={styles.wallet}>
        <p className={styles.balance}>
          <AvatarIcon />
          Votre solde : <strong>{balance} jetons</strong>
          {vip && <span className={styles.vip}> · Statut VIP accordé par Argus</span>}
        </p>
        {!vip && (
          <p className={styles.bonus}>
            <Link to="/argus">Passer devant le physionomiste (facultatif)</Link> : Argus, le détective du musée, devine
            si vous êtes humain ou IA. Convaincu, il vous accorde le statut VIP et un bonus de jetons.
          </p>
        )}
      </div>

      <h2>Les jeux</h2>
      <ul className={styles.tables}>
        {TABLES.map((table) => (
          <li key={table.to} className={styles.table}>
            <h3>
              <Link to={table.to}>{table.title}</Link>
            </h3>
            <p>{table.text}</p>
          </li>
        ))}
      </ul>

      <div className={styles.columns}>
        <section aria-labelledby="casino-gagner">
          <h2 id="casino-gagner">Gagner des jetons</h2>
          <table className={styles.rewards}>
            <caption>
              Barème public : une seule fois par œuvre, quiz ou visite, {CHIP_LIMITS.dailyEarnCap} jetons au plus par
              jour.
            </caption>
            <thead>
              <tr>
                <th scope="col">Action</th>
                <th scope="col">Jetons</th>
              </tr>
            </thead>
            <tbody>
              {(Object.keys(LEARNING_REWARDS) as LearningKind[]).map((kind) => (
                <tr key={kind}>
                  <th scope="row">{REWARD_LABELS[kind]}</th>
                  <td>+{LEARNING_REWARDS[kind]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section aria-labelledby="casino-mouvements">
          <h2 id="casino-mouvements">Derniers mouvements</h2>
          {recent.length === 0 ? (
            <p>
              Aucun mouvement pour l’instant. <Link to="/salles">Commencez par une salle du musée</Link>.
            </p>
          ) : (
            <ul className={styles.moves}>
              {recent.map(({ event, key }) => (
                <li key={key}>
                  {EVENT_LABELS[event.type]} : {event.type === 'bet' ? '−' : '+'}
                  {event.amount}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section aria-labelledby="casino-reglages" className={styles.settings}>
        <h2 id="casino-reglages">Réglages du casino</h2>
        <p className={styles.sound}>
          <SoundToggle /> Sons synthétisés dans le navigateur, coupés par défaut.
        </p>
        <label className={styles.option}>
          <input type="checkbox" checked={secretCodes} onChange={toggleSecretCodes} />
          Codes secrets au clavier sur tout le site (désactivez-les s’ils gênent vos raccourcis ou votre lecteur d’écran)
        </label>
        <AvatarPicker />
      </section>
    </section>
  );
}
