import { seasonLabel } from '../domain/competitions';
import type { RankChart } from '../domain/rankChart';
import { useI18n } from '../i18n/context';

/**
 * The chart's data as a table, for screen readers. Hidden in a div: a table ignores its own width
 * and would widen the page.
 */
export function RankTable({ chart }: { chart: RankChart }) {
  const { t, name } = useI18n();
  return (
    <div className="visually-hidden">
      <table>
        <caption>{t.linesLabel(t.competition[chart.competition])}</caption>
        <thead>
          <tr>
            <th scope="col">{t.player}</th>
            {chart.seasons.map((s) => (
              <th key={s.id} scope="col">
                {seasonLabel(s.year, s.competition)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {chart.lines.map((line) => (
            <tr key={line.player.id}>
              <th scope="row">{name(line.player)}</th>
              {chart.seasons.map((s) => (
                <td key={s.id}>{line.points.find((p) => p.season.id === s.id)?.rank ?? ''}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
