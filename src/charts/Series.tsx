import type { CSSProperties } from 'react';
import type { RankLine, RankPoint } from '../domain/stats';
import { useTint } from '../look/tint';
import { linePaths, xOf, yOf, type Frame } from './geometry';
import styles from './RankLines.module.css';

interface Props {
  line: RankLine;
  frame: Frame;
  /** Its turn among the lines as they draw themselves. */
  turn: number;
  active: boolean;
  /** Others stand out, and this one steps back. */
  dim: boolean;
  /** Tells that a mouse is over the line; without it a line is only its dots. */
  onHover?: (() => void) | undefined;
  onPoint: (point: RankPoint) => void;
  onPress: (point: RankPoint) => void;
}

const delay = (ms: number) => ({ '--delay': `${ms}ms` }) as CSSProperties;

/** One player's line through the seasons, with a dot on each and a gold one on a title. */
export function Series({ line, frame, turn, active, dim, onHover, onPoint, onPress }: Props) {
  const tint = useTint();
  const colour = tint(line.player.color);
  const { solid, bridges } = linePaths(frame, line.points);
  return (
    <g
      className={styles.series}
      data-dim={dim ? '' : undefined}
      data-active={active ? '' : undefined}
      style={delay(turn * 70)}
      onPointerEnter={(e) => e.pointerType !== 'touch' && onHover?.()}
    >
      {/* Keyed by position, not shape: a resize or a zoom reshapes the paths in place instead of
          mounting new ones, which would replay the draw-in. */}
      {bridges.map((d, i) => (
        <path key={`b${i}`} d={d} className={styles.bridge} stroke={colour} />
      ))}
      {solid.map((d, i) => (
        <path key={`s${i}`} d={d} className={styles.line} stroke={colour} pathLength={1} />
      ))}
      {onHover &&
        [...solid, ...bridges].map((d, i) => <path key={`h${i}`} d={d} className={styles.hit} />)}
      {line.points.map((p) => {
        const champion = p.rank === 1;
        return (
          <circle
            key={p.season.id}
            className={styles.dot}
            data-champion={champion ? '' : undefined}
            cx={xOf(frame, p.index)}
            cy={yOf(frame, p.rank)}
            r={champion ? 5.5 : 3.5}
            fill={colour}
            stroke={champion ? colour : undefined}
            style={delay(900 + turn * 70)}
            onPointerEnter={(e) => e.pointerType !== 'touch' && onPoint(p)}
            onClick={() => onPress(p)}
          />
        );
      })}
    </g>
  );
}
