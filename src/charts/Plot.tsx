import { useId, type SVGProps } from 'react';
import type { RankChart, RankLine, RankPoint } from '../domain/rankChart';
import { useI18n } from '../i18n/context';
import { useTint } from '../look/tint';
import { Axes } from './Axes';
import { xOf, yOf, type Frame } from './geometry';
import styles from './RankLines.module.css';
import { Series } from './Series';

interface Props extends SVGProps<SVGSVGElement> {
  chart: RankChart;
  frame: Frame;
  /** The players whose lines stand out; with none, everyone alike. */
  active: readonly number[];
  /** The result a finger is on: marked, since the finger hides it. */
  marked: { line: RankLine; point: RankPoint } | null;
  /** Told the player whose line a mouse is over; without it a line is only its dots. */
  onHover?: ((player: number) => void) | undefined;
  onPoint: (line: RankLine, point: RankPoint) => void;
  onPress: (point: RankPoint) => void;
}

/** The drawing itself: the axes and every line, the ones that stand out on top. */
export function Plot(props: Props) {
  const { chart, frame, active, marked, onHover, onPoint, onPress, ...svg } = props;
  const { t } = useI18n();
  const tint = useTint();
  const clipId = `clip-${useId().replace(/:/g, '')}`;
  const { width, height, padStart, padEnd } = frame;
  const isOn = (line: RankLine) => active.includes(line.player.id);
  const ordered = [...chart.lines].sort((a, b) => Number(isOn(a)) - Number(isOn(b)));
  const x = marked ? xOf(frame, marked.point.index) : 0;
  return (
    <svg
      {...svg}
      className={styles.svg}
      width={width}
      height={height}
      role="img"
      aria-label={t.linesLabel(t.competition[chart.competition])}
    >
      <defs>
        <clipPath id={clipId}>
          <rect x={padStart - 8} width={width - padStart - padEnd + 16} height={height} />
        </clipPath>
      </defs>
      <Axes chart={chart} frame={frame} />
      {marked && (
        <line
          className={styles.under}
          x1={x}
          x2={x}
          y1={frame.padTop}
          y2={height - frame.padBottom}
        />
      )}
      <g clipPath={`url(#${clipId})`}>
        {ordered.map((line, turn) => (
          <Series
            key={line.player.id}
            line={line}
            frame={frame}
            turn={turn}
            active={isOn(line)}
            dim={active.length > 0 && !isOn(line)}
            onHover={onHover && (() => onHover(line.player.id))}
            onPoint={(point) => onPoint(line, point)}
            onPress={onPress}
          />
        ))}
      </g>
      {marked && (
        <circle
          className={styles.ring}
          cx={x}
          cy={yOf(frame, marked.point.rank)}
          r={10}
          stroke={tint(marked.line.player.color)}
        />
      )}
    </svg>
  );
}
