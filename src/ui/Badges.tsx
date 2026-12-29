import type { Player } from '../../shared/types';
import { useI18n } from '../i18n/context';
import { useTint } from '../look/tint';
import styles from './Badges.module.css';
import { cssVars } from './cssVars';

/** Finishing position, as a quiet figure beside the player it belongs to. */
export function RankBadge({ rank }: { rank: number | null }) {
  const { t } = useI18n();
  return (
    <span
      className={`${styles.rank} num`}
      title={rank === null ? t.unknownRank : t.rankValue(rank)}
    >
      {rank ?? '–'}
    </span>
  );
}

export function PlayerDot({ player }: { player: Player }) {
  const tint = useTint();
  return (
    <span
      className={styles.dot}
      style={cssVars({ '--color': tint(player.color) })}
      aria-hidden="true"
    />
  );
}

/** One small disc per medal: a trophy cabinet at a glance. */
export function MedalPips({
  titles,
  seconds,
  thirds,
}: {
  titles: number;
  seconds: number;
  thirds: number;
}) {
  const pips = [
    ...Array<1>(titles).fill(1),
    ...Array<2>(seconds).fill(2),
    ...Array<3>(thirds).fill(3),
  ];
  return (
    <span className={styles.pips} aria-hidden="true">
      {pips.map((rank, i) => (
        <MetalDot key={i} rank={rank} size={12} />
      ))}
    </span>
  );
}

/** A small polished disc in gold, silver or bronze. */
export function MetalDot({ rank, size = 10 }: { rank: 1 | 2 | 3; size?: number }) {
  return (
    <span
      className={styles.metal}
      data-rank={rank}
      style={cssVars({ '--size': `${size}px` })}
      aria-hidden="true"
    />
  );
}
