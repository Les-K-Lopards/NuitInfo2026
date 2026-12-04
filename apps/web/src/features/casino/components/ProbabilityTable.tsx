import { formatProbability } from '@mnemosyne/core/casino';
import styles from './WheelPanels.module.css';
import { TableScroll } from './TableScroll';

export interface ProbabilityRow {
  id: string;
  label: string;
  probability: number;
  reason: string;
}

interface ProbabilityTableProps {
  rows: readonly ProbabilityRow[];
  /** Case sur laquelle la roue s'est arrêtée, mise en évidence. */
  selectedId?: string;
}

/** Alternative textuelle de la roue : chaque case, sa chance exacte et sa raison. */
export function ProbabilityTable({ rows, selectedId }: Readonly<ProbabilityTableProps>) {
  return (
    <TableScroll label="Chances de chaque salle">
      <table className={styles.table}>
        <caption>Chances de chaque salle (les cases de la roue ont exactement ces tailles)</caption>
        <thead>
          <tr>
            <th scope="col">Salle</th>
            <th scope="col">Chance</th>
            <th scope="col">Pourquoi</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className={row.id === selectedId ? styles.selected : undefined}>
              <th scope="row">
                {row.label}
                {row.id === selectedId && <span className={styles.badge}> (tirée)</span>}
              </th>
              <td>{formatProbability(row.probability)}</td>
              <td>{row.reason}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableScroll>
  );
}
