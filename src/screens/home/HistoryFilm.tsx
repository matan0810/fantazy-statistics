import { useEffect, useRef } from 'react';
import { MedalTable } from '../../components/MedalTable';
import { seasonLabel } from '../../domain/competitions';
import type { MedalFrame } from '../../domain/medalHistory';
import { useMedalHistory } from '../../hooks/useMedalHistory';
import { useI18n } from '../../i18n/context';
import { Button } from '../../ui/Button';
import { CloseIcon, PauseIcon, PlayIcon } from '../../ui/icons';
import styles from './HistoryFilm.module.css';
import { cssVars } from '../../ui/cssVars';

/**
 * The medal table from the first season to today, over the whole screen: it plays at once, and
 * the line under it stops at any season. Mounted only while it is shown.
 */
export function HistoryFilm({ frames, onClose }: { frames: MedalFrame[]; onClose: () => void }) {
  const { t, name } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  const { index, playing, toggle, seek } = useMedalHistory(frames.length);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  const frame = frames[index];
  if (!frame) return null;
  const { season, champion, rows } = frame;
  const last = frames.length - 1;
  const year = seasonLabel(season.year, season.competition);
  const competition = t.competition[season.competition];
  const line = champion ? t.historyChampion(competition, name(champion.player)) : competition;
  const action = playing ? t.historyPause : t.historyPlay;
  return (
    <dialog ref={ref} className={styles.film} aria-label={t.historyTitle} onClose={onClose}>
      <div className={styles.close}>
        <Button icon variant="quiet" aria-label={t.close} onClick={onClose}>
          <CloseIcon />
        </Button>
      </div>
      <div className={styles.head}>
        <p className={styles.year} dir="ltr">
          {year}
        </p>
        <p className={styles.season}>{line}</p>
      </div>
      <div className={styles.table}>
        <MedalTable rows={rows} champion={champion?.player.id} still />
      </div>
      {/* Time runs left to right, as on any chart, also in Hebrew. */}
      <div className={styles.controls} dir="ltr">
        <Button icon variant="quiet" onClick={toggle} aria-label={action} title={action}>
          {playing ? <PauseIcon /> : <PlayIcon />}
        </Button>
        <input
          className={styles.line}
          type="range"
          min={0}
          max={last}
          value={index}
          aria-label={t.historySeek}
          aria-valuetext={`${year}, ${line}`}
          style={cssVars({ '--done': last ? index / last : 1 })}
          onChange={(e) => seek(Number(e.target.value))}
        />
      </div>
    </dialog>
  );
}
