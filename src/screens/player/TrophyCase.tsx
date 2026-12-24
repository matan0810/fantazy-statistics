import type { HistoryEntry } from '../../domain/stats';
import { useI18n } from '../../i18n/context';
import { Shelf } from './Shelf';
import styles from './TrophyCase.module.css';

/** The trophy of every title, then a silver or bronze medal for every second and third place. */
export function TrophyCase({ history }: { history: HistoryEntry[] }) {
  const { t } = useI18n();
  const finished = (rank: number) => history.filter((h) => h.result.rank === rank);
  const titles = finished(1);
  const medals = [...finished(2), ...finished(3)];
  return (
    <div className={styles.cabinet}>
      {titles.length + medals.length > 0 && <p className={styles.hint}>{t.trophyHint}</p>}
      {titles.length ? (
        <Shelf entries={titles} kind="trophies" />
      ) : (
        <p className={styles.empty}>{t.noTrophies}</p>
      )}
      {medals.length > 0 && <Shelf entries={medals} kind="medals" />}
    </div>
  );
}
