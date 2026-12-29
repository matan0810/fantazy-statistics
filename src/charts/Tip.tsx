import { Details } from './Details';
import styles from './Details.module.css';
import { xOf, yOf, type Frame } from './geometry';
import type { Probe } from './probe';

/** Half the widest tip: closer to an edge than this it would be cut. */
const HALF = 90;

/** What a result was, over its dot. */
export function Tip({ frame, probe }: { frame: Frame; probe: Probe }) {
  const { line, point, pinned } = probe;
  return (
    <div
      className={styles.tip}
      dir="auto"
      data-pinned={pinned ? '' : undefined}
      style={{
        left: Math.min(Math.max(xOf(frame, point.index), HALF), frame.width - HALF),
        top: yOf(frame, point.rank),
      }}
    >
      <Details line={line} point={point} link={pinned} />
    </div>
  );
}
