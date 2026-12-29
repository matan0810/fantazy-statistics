import { useMemo } from 'react';
import type { CompetitionId } from '../../shared/types';
import { RankLines } from '../charts/RankLines';
import { COMPETITIONS, MAIN_COMPETITION } from '../domain/competitions';
import { rankChart } from '../domain/rankChart';
import { replaceRoute } from '../hooks/useRoute';
import { useI18n } from '../i18n/context';
import { useLeague } from '../league';
import { Segmented } from '../ui/Segmented';
import styles from './Room.module.css';

/** Every player as a line through the seasons, one competition at a time. */
export function LinesScreen({ competition = MAIN_COMPETITION }: { competition?: CompetitionId }) {
  const { t } = useI18n();
  const league = useLeague();
  const chart = useMemo(() => rankChart(league, competition), [league, competition]);
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{t.linesTitle}</h1>
      <p className={styles.note}>{t.linesHint}</p>
      <div className={styles.lines}>
        <Segmented
          label={t.pickCompetition}
          value={competition}
          onChange={(id) => replaceRoute({ name: 'lines', competition: id })}
          options={COMPETITIONS.map((c) => ({ value: c.id, label: t.competitionShort[c.id] }))}
        />
        <RankLines chart={chart} />
      </div>
    </main>
  );
}
