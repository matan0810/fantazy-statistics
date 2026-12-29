import { COMPETITIONS } from '../domain/competitions';
import { DEFAULT_COMPETITIONS, useCompetitionFilter } from '../hooks/useCompetitionFilter';
import { useI18n } from '../i18n/context';
import { useArt } from '../ui/art';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import styles from './Counted.module.css';

/**
 * Which competitions the legends and the records count: a window of its own, so a press meant for
 * a competition cannot land on a page of the menu. Each is a whole line, and says if it counts.
 */
export function Counted({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const { trophy } = useArt();
  const { active, toggle, reset } = useCompetitionFilter();
  const asAtFirst = active.join() === DEFAULT_COMPETITIONS.join();
  return (
    <Dialog open={open} title={t.filterLabel} onClose={onClose}>
      <div className={styles.counted}>
        <p id="counted-where">{t.filterWhere}</p>
        <div role="group" aria-label={t.filterLabel} aria-describedby="counted-where">
          {COMPETITIONS.map(({ id }) => {
            const on = active.includes(id);
            return (
              <label key={id} className={styles.line} data-on={on ? '' : undefined}>
                <img src={trophy[id]} width={40} height={45} alt="" />
                <span className={styles.name}>{t.competition[id]}</span>
                <span className={styles.state} aria-hidden="true">
                  {on ? t.countedOn : t.countedOff}
                </span>
                <input type="checkbox" role="switch" checked={on} onChange={() => toggle(id)} />
              </label>
            );
          })}
        </div>
        <div className={styles.actions}>
          <Button variant="primary" onClick={onClose}>
            {t.tour.done}
          </Button>
          <Button variant="quiet" disabled={asAtFirst} onClick={reset}>
            {t.countedReset}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
