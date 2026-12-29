import { seasonLabel } from '../domain/competitions';
import type { RankChart } from '../domain/rankChart';
import { inView, labelStep, xOf, yOf, type Frame } from './geometry';
import styles from './RankLines.module.css';

/** The places at the side, first at the top, and the seasons in sight along the bottom. */
export function Axes({ chart, frame }: { chart: RankChart; frame: Frame }) {
  const { width, height, padStart, padEnd, view } = frame;
  const step = labelStep(width - padStart - padEnd, Math.max(1, view.to - view.from));
  return (
    <>
      {Array.from({ length: chart.maxRank }, (_, i) => i + 1).map((rank) => (
        <g key={rank}>
          <line
            className={rank === 1 ? `${styles.grid} ${styles.gridTop}` : styles.grid}
            x1={padStart}
            x2={width - padEnd}
            y1={yOf(frame, rank)}
            y2={yOf(frame, rank)}
          />
          <text
            className={rank === 1 ? `${styles.axis} ${styles.axisTop}` : styles.axis}
            x={8}
            y={yOf(frame, rank) + 4}
          >
            {rank}
          </text>
        </g>
      ))}
      {chart.seasons.map((s, i) =>
        inView(frame, i) && (i - Math.round(view.to)) % step === 0 ? (
          <text
            key={s.id}
            className={styles.axis}
            x={xOf(frame, i)}
            y={height - 6}
            textAnchor="middle"
          >
            {seasonLabel(s.year, s.competition)}
          </text>
        ) : null,
      )}
    </>
  );
}
