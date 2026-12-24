import { CompetitionFilter } from '../../components/CompetitionFilter';
import { MedalTable } from '../../components/MedalTable';
import { medalTable } from '../../domain/stats';
import { useCompetitionFilter } from '../../hooks/useCompetitionFilter';
import { useMedalHistory } from '../../hooks/useMedalHistory';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import { ChevronIcon } from '../../ui/icons';
import { Section } from '../../ui/Section';
import styles from '../Home.module.css';
import { HistoryPlayer } from './HistoryPlayer';
import { ShareMedals } from './ShareMedals';

/**
 * The hall of legends: the medal table, played back from the first season on demand. It counts
 * the competitions named under it, here and on the records page.
 */
export function Legends() {
  const { t } = useI18n();
  const league = useLeague();
  const { active, filter, toggle } = useCompetitionFilter();
  const history = useMedalHistory(league, filter);
  const frame = history.frames[history.index];
  const inThePast = history.index < history.frames.length - 1;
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
      {frame ? (
        <>
          <HistoryPlayer history={history} frame={frame} />
          <MedalTable
            rows={frame.rows}
            champion={inThePast || history.playing ? frame.champion?.player.id : undefined}
          />
        </>
      ) : (
        <p className={styles.empty}>{t.noCompetitions}</p>
      )}
      <CompetitionFilter active={active} onToggle={toggle} />
      {frame && (
        <div className={styles.share}>
          <ShareMedals table={medalTable(league, filter)} active={active} />
        </div>
      )}
    </Section>
  );
}
