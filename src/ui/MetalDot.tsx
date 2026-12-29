import styles from './Badges.module.css';
import { cssVars } from './cssVars';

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
