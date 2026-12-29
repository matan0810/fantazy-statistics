import styles from './Badges.module.css';
import { MetalDot } from './MetalDot';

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
