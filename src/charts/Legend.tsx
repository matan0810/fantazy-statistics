import type { CSSProperties } from 'react';
import type { RankLine } from '../domain/stats';
import { useI18n } from '../i18n/context';
import { useTint } from '../look/tint';
import { PlayerDot } from '../ui/Badges';
import styles from './Legend.module.css';

interface Props {
  lines: RankLine[];
  /** The players picked to be compared; none is everyone alike. */
  picked: readonly number[];
  onPick: (ids: number[]) => void;
  onHover: (id: number | null) => void;
}

/** The names under the chart: each lights its line, and several can stay lit together. */
export function Legend({ lines, picked, onPick, onHover }: Props) {
  const { t, name } = useI18n();
  const tint = useTint();
  const toggled = (id: number) =>
    picked.includes(id) ? picked.filter((other) => other !== id) : [...picked, id];
  return (
    <div className={styles.legend} role="group" aria-label={t.player}>
      <button
        type="button"
        className={styles.chip}
        aria-pressed={picked.length === 0}
        onClick={() => onPick([])}
      >
        {t.showAll}
      </button>
      {lines.map(({ player, titles }) => (
        <button
          key={player.id}
          type="button"
          className={styles.chip}
          style={{ '--color': tint(player.color) } as CSSProperties}
          aria-pressed={picked.includes(player.id)}
          onClick={() => {
            onPick(toggled(player.id));
            onHover(null);
          }}
          onPointerEnter={(e) => e.pointerType !== 'touch' && onHover(player.id)}
          onPointerLeave={() => onHover(null)}
        >
          <PlayerDot player={player} />
          {name(player)}
          {titles > 0 && <span className={styles.count}>{titles}</span>}
        </button>
      ))}
    </div>
  );
}
