import type { CSSProperties } from 'react';
import { seasonLabel } from '../../domain/competitions';
import type { MedalFrame } from '../../domain/medalHistory';
import type { MedalHistory } from '../../hooks/useMedalHistory';
import { useI18n } from '../../i18n/context';
import { Button } from '../../ui/Button';
import { PauseIcon, PlayIcon } from '../../ui/icons';
import styles from './HistoryPlayer.module.css';

/**
 * The medal table through the years, once it is opened: the season the table stands at in words,
 * and a line of seasons to play or drag along.
 */
export function HistoryPlayer({ history, frame }: { history: MedalHistory; frame: MedalFrame }) {
  const { t, name } = useI18n();
  const { frames, index, playing, toggle, seek } = history;
  const last = frames.length - 1;
  const { season, champion } = frame;
  const label = `${t.competition[season.competition]} ${seasonLabel(season.year, season.competition)}`;
  const line = champion ? t.historyChampion(label, name(champion.player)) : label;
  const action = playing ? t.historyPause : t.historyPlay;
  return (
    <div className={styles.player}>
      <p className={styles.season}>{line}</p>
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
          aria-valuetext={line}
          style={{ '--done': last ? index / last : 1 } as CSSProperties}
          onChange={(e) => seek(Number(e.target.value))}
        />
      </div>
    </div>
  );
}
