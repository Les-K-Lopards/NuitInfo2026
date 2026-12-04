import { useId, useState } from 'react';
import { formatProbability, WHEEL_PARAMS, type RoomScore } from '@mnemosyne/core/casino';
import styles from './WheelPanels.module.css';
import { buttonClassName } from '../../../design/Button';

interface WheelExplanationProps {
  scores: readonly RoomScore[];
  labels: Readonly<Record<string, string>>;
}

const decimal = (value: number) => value.toLocaleString('fr-FR', { maximumFractionDigits: 2 });

/** Bouton « Pourquoi ? » : le calcul de la roue, sans boîte noire. */
export function WheelExplanation({ scores, labels }: Readonly<WheelExplanationProps>) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const { temperature, exploration, epsilon } = WHEEL_PARAMS;
  return (
    <section className={styles.explanation} aria-label="Explication du calcul de la roue">
      <button
        type="button"
        className={buttonClassName('secondary')}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        Pourquoi ces chances ?
      </button>
      <div id={panelId} hidden={!open}>
        <p>
          La roue n’est pas truquée, elle est <strong>personnalisée</strong>. Pour chaque salle, on additionne votre{' '}
          <em>affinité</em> (les thèmes des œuvres que vous avez lues) et un <em>bonus de découverte</em> (×{' '}
          {decimal(exploration)}) pour les salles encore peu visitées.
        </p>
        <p>
          Ces scores passent dans une fonction <em>softmax</em> à température {decimal(temperature)} : plus un score est
          élevé, plus la case est grande. Enfin, {formatProbability(epsilon)} de la roue sont partagés équitablement :
          chaque salle garde toujours sa chance. C’est le compromis « exploiter / explorer » des algorithmes de bandit.
        </p>
        <table className={styles.table}>
          <caption>Détail du calcul</caption>
          <thead>
            <tr>
              <th scope="col">Salle</th>
              <th scope="col">Affinité</th>
              <th scope="col">Découverte</th>
              <th scope="col">Score</th>
              <th scope="col">Chance</th>
            </tr>
          </thead>
          <tbody>
            {scores.map((room) => (
              <tr key={room.roomId}>
                <th scope="row">{labels[room.roomId] ?? room.roomId}</th>
                <td>{decimal(room.affinity)}</td>
                <td>{formatProbability(room.novelty)}</td>
                <td>{decimal(room.score)}</td>
                <td>{formatProbability(room.probability)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
