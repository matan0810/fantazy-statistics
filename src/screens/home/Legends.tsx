import { useMemo } from 'react';
import { NoneCounted } from '../../components/NoneCounted';
import { MedalTable } from '../../components/MedalTable';
import { medalHistory } from '../../domain/medalHistory';
import { useCompetitionFilter } from '../../hooks/useCompetitionFilter';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import { ChevronIcon } from '../../ui/icons';
import { Section } from '../../ui/Section';
import styles from '../Home.module.css';
import { HistoryInvite } from './HistoryInvite';
import { ShareMedals } from './ShareMedals';

/**
 * The legends: the medal table as it is today, and under it the film of how it came to
 * be. It counts the competitions chosen in the settings, like the records page.
 */
export function Legends() {
  const { t } = useI18n();
  const league = useLeague();
  const { active, filter } = useCompetitionFilter();
  const frames = useMemo(() => medalHistory(league, filter), [league, filter]);
  const today = frames.at(-1);
  return (
    <Section
      title={t.legendsTitle}
      hint={t.legendsHint}
      id="medals"
      action={
        <a className={styles.more} href="#/records">
          {t.allRecords}
          <ChevronIcon />
        </a>
      }
    >
      {today ? (
        <>
          <MedalTable rows={today.rows} />
          {frames.length > 1 && <HistoryInvite frames={frames} />}
        </>
      ) : (
        <NoneCounted />
      )}
      {today && (
        <div className={styles.share}>
          <ShareMedals table={today.rows} active={active} />
        </div>
      )}
    </Section>
  );
}
