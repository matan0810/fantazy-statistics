import { useMemo } from 'react';
import { RankLines } from '../../charts/RankLines';
import type { CompetitionCareer as Career } from '../../domain/career';
import { rankChart } from '../../domain/rankChart';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import styles from '../Player.module.css';

/** What a player did in one competition: the figures, and their line through its seasons. */
export function CompetitionCareer({ career, playerId }: { career: Career; playerId: number }) {
  const { t } = useI18n();
  const league = useLeague();
  const chart = useMemo(() => rankChart(league, career.competition), [league, career.competition]);
  const figures = [
    { value: career.appearances, label: t.seasons },
    { value: career.titles, label: t.titles },
    { value: career.podiums, label: t.podiums },
    { value: career.average, label: t.average },
    { value: career.best, label: t.best },
  ].filter((f) => f.value !== null);
  return (
    <>
      <p className={`${styles.careerStats} num`}>
        {figures.map((f) => (
          <span key={f.label}>
            <b>{f.value}</b> {f.label}
          </span>
        ))}
      </p>
      <RankLines chart={chart} focus={playerId} />
    </>
  );
}
