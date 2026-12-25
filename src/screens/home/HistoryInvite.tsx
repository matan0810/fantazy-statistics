import { useState } from 'react';
import type { MedalFrame } from '../../domain/medalHistory';
import { useI18n } from '../../i18n/context';
import { PlayIcon } from '../../ui/icons';
import { HistoryFilm } from './HistoryFilm';
import styles from './HistoryInvite.module.css';

/** Under today's table: a play button that shows how it came to be. */
export function HistoryInvite({ frames }: { frames: MedalFrame[] }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={styles.invite} onClick={() => setOpen(true)}>
        <span className={styles.play}>
          <PlayIcon />
        </span>
        <span>
          <span className={styles.title}>{t.historyTitle}</span>
          <span className={styles.hint}>{t.historyHint}</span>
        </span>
      </button>
      {open && <HistoryFilm frames={frames} onClose={() => setOpen(false)} />}
    </>
  );
}
