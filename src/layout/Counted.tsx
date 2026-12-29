import { useEffect, useState } from 'react';
import { COMPETITIONS } from '../domain/competitions';
import { DEFAULT_COMPETITIONS, useCompetitionFilter } from '../hooks/useCompetitionFilter';
import { useI18n } from '../i18n/context';
import { useArt } from '../ui/art';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { SlidersIcon } from '../ui/icons';
import styles from './Counted.module.css';
import { onOpenCounted } from './openCounted';

/**
 * Which competitions the legends and the records count: a sign in the header and how many, on
 * every page, and its window, where each is a whole line and says if it counts.
 */
export function Counted() {
  const [open, setOpen] = useState(false);
  const onClose = () => setOpen(false);
  useEffect(() => onOpenCounted(() => setOpen(true)), []);
  const { t } = useI18n();
  const { trophy } = useArt();
  const { active, toggle, reset } = useCompetitionFilter();
  const word = t.filterWord(active.length);
  const asAtFirst = active.join() === DEFAULT_COMPETITIONS.join();
  return (
    <>
      <Button
        variant="quiet"
        className={styles.sign}
        aria-haspopup="dialog"
        aria-label={`${active.length} ${word} ${t.filterOf(COMPETITIONS.length)}`}
        title={t.filterLabel}
        data-tour="counted"
        onClick={() => setOpen(true)}
      >
        <SlidersIcon />
        <span className={`${styles.many} num`}>{active.length}</span>{' '}
        <span className={styles.word}>{word}</span>
      </Button>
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
    </>
  );
}
