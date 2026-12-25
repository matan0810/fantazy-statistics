import { CompetitionFilter } from '../../components/CompetitionFilter';
import { MedalTable } from '../../components/MedalTable';
import { medalTable } from '../../domain/stats';
import { useCompetitionFilter } from '../../hooks/useCompetitionFilter';
import { useMedalHistory } from '../../hooks/useMedalHistory';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import { ChevronIcon, HistoryIcon } from '../../ui/icons';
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
  return (
    <Section
      title={t.legendsTitle}
      hint={t.legendsHint}
      id="medals"
      action={
        <div className={styles.ways}>
          {frame && (
            <button
              type="button"
              className={styles.more}
              onClick={history.open ? history.close : history.toggle}
            >
              <HistoryIcon />
              {history.open ? t.historyClose : t.historyOpen}
            </button>
          )}
          <a className={styles.more} href="#/records">
            {t.allRecords}
            <ChevronIcon />
          </a>
        </div>
      }
    >
      {frame ? (
        <>
          {history.open && <HistoryPlayer history={history} frame={frame} />}
          <MedalTable
            rows={frame.rows}
            champion={history.open ? frame.champion?.player.id : undefined}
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
