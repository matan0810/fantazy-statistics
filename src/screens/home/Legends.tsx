import { CompetitionFilter } from '../../components/CompetitionFilter';
import { MedalTable } from '../../components/MedalTable';
import { medalTable } from '../../domain/stats';
import { useCompetitionFilter } from '../../hooks/useCompetitionFilter';
import { useMedalHistory } from '../../hooks/useMedalHistory';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import { ChevronIcon } from '../../ui/icons';
import { Segmented } from '../../ui/Segmented';
import { Section } from '../../ui/Section';
import styles from '../Home.module.css';
import { HistoryPlayer } from './HistoryPlayer';
import { ShareMedals } from './ShareMedals';

/**
 * The hall of legends: the medal table, as it is today or season by season from the first. It
 * counts the competitions named under it, here and on the records page.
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
        <a className={styles.more} href="#/records">
          {t.allRecords}
          <ChevronIcon />
        </a>
      }
    >
      {frame ? (
        <>
          <Segmented
            label={t.historyLabel}
            value={history.open ? 'years' : 'today'}
            options={[
              { value: 'today', label: t.historyToday },
              { value: 'years', label: t.historyYears },
            ]}
            onChange={(shown) => {
              if (shown === 'today') history.close();
              else if (!history.open) history.toggle();
            }}
          />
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
