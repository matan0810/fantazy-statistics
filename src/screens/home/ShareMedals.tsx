import type { CompetitionId } from '../../../shared/types';
import { ShareMenu } from '../../components/ShareMenu';
import type { Career } from '../../domain/career';
import { medalSheet } from '../../export/tables';
import { useI18n } from '../../i18n/context';
import { countedText } from '../../i18n/counted';
import { medalOf } from '../../ui/enamel';

/** The medal table as a picture or a spreadsheet. */
export function ShareMedals({ table, active }: { table: Career[]; active: CompetitionId[] }) {
  const { t, name, language } = useI18n();
  const most = table[0]?.titles || 1;
  return (
    <ShareMenu
      title={`${t.brand} · ${t.medalTable}`}
      sheet={() => medalSheet(table, t, name)}
      image={() => ({
        eyebrow: `${t.brand} · ${t.legendsTitle}`,
        title: t.medalTable,
        subtitle: countedText(active, t),
        accent: '#c8a96a',
        rtl: language === 'he',
        footer: t.brand,
        rows: table.map((row, i) => ({
          rank: i + 1,
          name: name(row.player),
          color: row.player.color,
          medal: medalOf(row.player),
          sub: `${t.seconds} ${row.seconds} · ${t.thirds} ${row.thirds} · ${t.seasonCount(row.appearances)}`,
          value: row.titles,
          valueLabel: t.titles,
          note: null,
          ratio: row.titles / most,
        })),
      })}
    />
  );
}
