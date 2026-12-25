import type { Season } from '../../../shared/types';
import { ShareMenu } from '../../components/ShareMenu';
import { competition } from '../../domain/competitions';
import type { Placing } from '../../domain/stats';
import { standingsSheet } from '../../export/tables';
import { useI18n } from '../../i18n/context';
import { isolate } from '../../i18n/isolate';
import { medalOf } from '../../ui/enamel';

/** The season's final table as a picture or a spreadsheet. */
export function ShareSeason({
  season,
  table,
  title,
}: {
  season: Season;
  table: Placing[];
  title: string;
}) {
  const { t, name, language } = useI18n();
  const top = table[0]?.result.points ?? 0;
  return (
    <ShareMenu
      title={`${title} · ${t.finalStandings}`}
      sheet={() => standingsSheet(table, t, name)}
      image={() => ({
        eyebrow: `${t.brand} · ${t.finalStandings}`,
        title,
        subtitle: [season.name, t.fieldCount(table.length)].filter(Boolean).join(' · '),
        accent: competition(season.competition).color,
        rtl: language === 'he',
        footer: t.brand,
        rows: table.map((p) => ({
          rank: p.result.rank,
          name: name(p.player),
          color: p.player.color,
          medal: medalOf(p.player),
          sub: [p.result.team, p.result.coach && `${t.coach}: ${p.result.coach}`]
            .filter((part) => part !== null)
            .map(isolate)
            .join(' · '),
          value: p.result.points,
          valueLabel: p.result.points === null ? '' : t.pointsShort,
          note: p.gap ? `-${p.gap}` : null,
          ratio: p.result.points !== null && top ? p.result.points / top : null,
        })),
      })}
    />
  );
}
