import type { RankPoint } from '../domain/rankChart';
import type { View } from './zoom';

/**
 * The plot area. Time always runs left to right, as on any chart, in Hebrew too; the
 * visible stretch of seasons is `view`, so the chart can be zoomed and panned.
 */
export interface Frame {
  width: number;
  height: number;
  padTop: number;
  padBottom: number;
  padStart: number;
  padEnd: number;
  maxRank: number;
  view: View;
}

const inner = (f: Frame) => f.width - f.padStart - f.padEnd;

export function xOf(f: Frame, index: number): number {
  const span = f.view.to - f.view.from;
  if (span <= 0) return f.padStart + inner(f) / 2;
  return f.padStart + ((index - f.view.from) * inner(f)) / span;
}

/** The season position under an x coordinate: the inverse of xOf. */
export function indexAt(f: Frame, x: number): number {
  const w = inner(f) || 1;
  return f.view.from + ((x - f.padStart) / w) * (f.view.to - f.view.from);
}

export function yOf(f: Frame, rank: number): number {
  const h = f.height - f.padTop - f.padBottom;
  return f.padTop + (f.maxRank <= 1 ? 0 : ((rank - 1) * h) / (f.maxRank - 1));
}

/** Whether a season is in the stretch that is seen now. */
export const inView = ({ view }: Frame, index: number): boolean =>
  index >= view.from - 0.01 && index <= view.to + 0.01;

/**
 * Splits a player's points into runs of consecutive seasons, each drawn as a smooth
 * curve (level tangents at every point, the usual bump-chart shape). Seasons the player
 * missed leave a gap, bridged by a separate faint path.
 */
export function linePaths(
  f: Frame,
  points: readonly RankPoint[],
): { solid: string[]; bridges: string[] } {
  const solid: string[] = [];
  const bridges: string[] = [];
  let current = '';
  points.forEach((p, i) => {
    const x = xOf(f, p.index);
    const y = yOf(f, p.rank);
    const prev = points[i - 1];
    if (!prev) {
      current = `M${x},${y}`;
      return;
    }
    const px = xOf(f, prev.index);
    const py = yOf(f, prev.rank);
    const mid = (px + x) / 2;
    const curve = `C${mid},${py} ${mid},${y} ${x},${y}`;
    if (p.index - prev.index === 1) {
      current += curve;
    } else {
      if (current.includes('C')) solid.push(current);
      bridges.push(`M${px},${py}${curve}`);
      current = `M${x},${y}`;
    }
  });
  if (current.includes('C')) solid.push(current);
  return { solid, bridges };
}

/** Every how many seasons a label fits: 1, 2 or 3, by the room per visible season. */
export function labelStep(width: number, visibleSpan: number): number {
  const room = visibleSpan > 0 ? width / visibleSpan : width;
  return room < 34 ? 3 : room < 52 ? 2 : 1;
}

/**
 * The result nearest a finger: the season under it first, then the closest line there. A finger is
 * wider than a dot, so it never has to land on one.
 */
export function nearestPoint<L extends { points: readonly RankPoint[] }>(
  f: Frame,
  lines: readonly L[],
  x: number,
  y: number,
): { line: L; point: RankPoint; distance: number } | null {
  let best: { line: L; point: RankPoint; distance: number; across: number } | null = null;
  for (const line of lines)
    for (const point of line.points) {
      if (!inView(f, point.index)) continue;
      const across = Math.abs(xOf(f, point.index) - x);
      const distance = Math.hypot(across, yOf(f, point.rank) - y);
      const closer =
        !best ||
        across < best.across - 0.5 ||
        (across < best.across + 0.5 && distance < best.distance);
      if (closer) best = { line, point, distance, across };
    }
  return best;
}
