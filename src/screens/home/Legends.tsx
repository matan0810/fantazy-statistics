import { useMemo } from 'react';
import { CompetitionFilter } from '../../components/CompetitionFilter';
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
 * The hall of legends: the medal table as it is today, and under it the film of how it came to
 * be. It counts the competitions named under it, here and on the records page.
 */
export function Legends() {
  const { t } = useI18n();
  const league = useLeague();
  const { active, filter, toggle } = useCompetitionFilter();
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
        <p className={styles.empty}>{t.noCompetitions}</p>
      )}
      <CompetitionFilter active={active} onToggle={toggle} />
      {today && (
        <div className={styles.share}>
          <ShareMedals table={today.rows} active={active} />
        </div>
      )}
    </Section>
  );
}
