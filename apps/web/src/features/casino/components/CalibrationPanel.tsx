import { calibrationReport, PAYOUT_TABLE, type CalibrationVerdict } from '@mnemosyne/core/casino';
import type { BluffRecord } from '../store';
import panels from './WheelPanels.module.css';
import { TableScroll } from './TableScroll';

const VERDICTS: Readonly<Record<CalibrationVerdict, string>> = {
  'pas-assez': 'Jouez encore quelques manches : votre bilan de calibration apparaîtra ici.',
  surconfiant:
    'Vous misez gros plus souvent que vous n’avez raison, comme une IA qui se trompe avec aplomb. Quand vous doutez, misez petit.',
  prudent: 'Vous avez raison plus souvent que vous ne le croyez : osez miser davantage.',
  calibre:
    'Votre confiance colle à votre taux de réussite : elle est bien calibrée. C’est tout l’art de l’esprit critique.',
};

const percent = (value: number) => `${Math.round(value * 100)} %`;

/** Table publique des cotes et bilan « confiance annoncée / réussite réelle ». */
export function CalibrationPanel({ history }: Readonly<{ history: readonly BluffRecord[] }>) {
  const report = calibrationReport(history);
  return (
    <section aria-labelledby="calibration-title">
      <h2 id="calibration-title">Cotes et calibration</h2>
      <p>
        Gains et pertes sont calculés pour qu’en moyenne, vous gagniez le plus en misant exactement
        votre vraie confiance (règle de score « propre », dérivée du score de Brier). Ni bluff, ni
        fausse modestie.
      </p>
      <TableScroll label="Table des cotes">
        <table className={panels.table}>
          <caption>Table des cotes</caption>
          <thead>
            <tr>
              <th scope="col">Mise</th>
              <th scope="col">Confiance annoncée</th>
              <th scope="col">Si vous avez raison</th>
              <th scope="col">Si vous avez tort</th>
              <th scope="col">Vos manches</th>
              <th scope="col">Votre réussite</th>
            </tr>
          </thead>
          <tbody>
            {PAYOUT_TABLE.map((row) => {
              const bucket = report.buckets.find((b) => b.stake === row.stake);
              return (
                <tr key={row.stake}>
                  <th scope="row">{row.stake}</th>
                  <td>{percent(row.confidence)}</td>
                  <td>+{row.win}</td>
                  <td>{row.lose}</td>
                  <td>{bucket?.count ?? 0}</td>
                  <td>{bucket ? percent(bucket.hitRate) : '–'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </TableScroll>
      <p>
        {VERDICTS[report.verdict]}
        {report.rounds > 0 &&
          ` Score de Brier moyen : ${report.meanBrier.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} (0 = parfait, 0,25 = pile ou face).`}
      </p>
    </section>
  );
}
