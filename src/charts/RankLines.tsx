import { useRef, useState } from 'react';
import type { RankChart, RankLine, RankPoint } from '../domain/rankChart';
import { useElementWidth } from '../hooks/useElementWidth';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useReveal } from '../hooks/useReveal';
import { navigate } from '../hooks/useRoute';
import { useI18n } from '../i18n/context';
import { Details } from './Details';
import details from './Details.module.css';
import { inView, nearestPoint, xOf, yOf, type Frame } from './geometry';
import { Legend } from './Legend';
import { Plot } from './Plot';
import styles from './RankLines.module.css';
import { RankTable } from './RankTable';
import { useDrawn } from './useDrawn';
import { useZoomPan } from './useZoomPan';
import { fullView, isZoomed, refit, type View } from './zoom';
import { ZoomButtons } from './ZoomButtons';

interface Props {
  chart: RankChart;
  /** Player page: this player's line stands out, there is no legend. */
  focus?: number;
}

interface Probe {
  line: RankLine;
  point: RankPoint;
  pinned: boolean;
}

/** How far from a result a tap still means it, in pixels. */
const REACH = 44;

/**
 * The signature chart: every player is a line through the seasons of one competition,
 * placed by final rank (first at the top). Champion seasons are gold dots. Time runs left
 * to right, as on any chart. The time axis zooms and pans (useZoomPan.ts). Hovering or choosing a
 * player picks out their line; a dot shows the season and links to it. A finger slides along the
 * chart, and the nearest result follows it.
 */
export function RankLines({ chart, focus }: Props) {
  const { t } = useI18n();
  const [ref, width] = useElementWidth<HTMLDivElement>();
  // Under a finger the details have a line of their own: over the chart they would hide it.
  const finger = useMediaQuery('(pointer: coarse)');
  const svg = useRef<SVGSVGElement>(null);
  // the lines draw themselves when the chart comes into view, not when the page loads
  const [revealRef, shown] = useReveal<HTMLDivElement>();
  const columns = chart.seasons.length;
  const [selected, setSelected] = useState<readonly number[]>([]);
  const [hovered, setHovered] = useState<number | null>(null);
  const [probe, setProbe] = useState<Probe | null>(null);
  const [view, setView] = useState<View>(() => fullView(columns));
  // A new competition starts on its whole history, and a season that arrives finds its room.
  const [seen, setSeen] = useState(chart);
  if (seen !== chart) {
    setSeen(chart);
    setView(
      seen.competition === chart.competition
        ? refit(view, seen.seasons.length, columns)
        : fullView(columns),
    );
    setProbe(null);
  }

  const frame: Frame = {
    width,
    height: Math.round(Math.min(400, Math.max(250, width * 0.4))),
    padTop: 18,
    padBottom: 30,
    padStart: 30,
    padEnd: 20,
    maxRank: chart.maxRank,
    view,
  };
  // Whoever was picked and has no line in this competition would only dim all the others.
  const picked = selected.filter((id) => chart.lines.some((l) => l.player.id === id));
  const zoomed = isZoomed(view, columns);

  const { pressed, onPointerEnd, ...gestures } = useZoomPan({
    svg,
    frame,
    columns,
    setView,
    // The result nearest the finger, of the lines that stand out; a tap far from any clears it.
    onFinger: (x, y, how) => {
      const wanted = focus != null ? [focus] : picked;
      const lines = chart.lines.filter((l) => !wanted.length || wanted.includes(l.player.id));
      const near = nearestPoint(frame, lines, x, y);
      const reached = near && (how === 'slide' || near.distance <= REACH);
      setProbe(reached ? { line: near.line, point: near.point, pinned: true } : null);
    },
  });

  const single = focus ?? probe?.line.player.id ?? hovered;
  const active: readonly number[] = single != null ? [single] : picked;
  const drawn = useDrawn(chart.competition, shown, active.length > 0);
  const told = probe && inView(frame, probe.point.index) ? probe : null;

  return (
    <div
      ref={revealRef}
      data-shown={shown ? '' : undefined}
      data-drawn={drawn ? '' : undefined}
      className={styles.chart}
    >
      {columns > 3 && <ZoomButtons view={view} columns={columns} onView={setView} hint={!finger} />}

      <div className={styles.wrap} ref={ref} dir="ltr" data-zoomed={zoomed ? '' : undefined}>
        {width > 0 && (
          <Plot
            key={chart.competition}
            ref={svg}
            chart={chart}
            frame={frame}
            active={active}
            marked={finger ? told : null}
            onHover={focus == null ? setHovered : undefined}
            onPoint={(line, point) => setProbe({ line, point, pinned: false })}
            // A finger was answered when it was lifted, by whatever is nearest to it.
            onPress={(point) =>
              pressed() === 'mouse' && navigate({ name: 'season', id: point.season.id })
            }
            {...gestures}
            onPointerCancel={onPointerEnd}
            onPointerLeave={(e) => {
              onPointerEnd(e);
              setHovered(null);
              if (e.pointerType !== 'touch' && !probe?.pinned) setProbe(null);
            }}
          />
        )}
        {told && !finger && (
          <div
            className={details.tip}
            dir="auto"
            data-pinned={told.pinned ? '' : undefined}
            style={{
              left: Math.min(Math.max(xOf(frame, told.point.index), 90), width - 90),
              top: yOf(frame, told.point.rank),
            }}
          >
            <Details line={told.line} point={told.point} link={told.pinned} />
          </div>
        )}
      </div>

      {finger && (
        <div className={details.strip} aria-live="polite">
          {told ? (
            <Details line={told.line} point={told.point} link />
          ) : (
            <span className={details.hint}>{t.touchHint}</span>
          )}
        </div>
      )}
      {focus == null && (
        <Legend
          lines={chart.lines}
          picked={picked}
          onPick={(ids) => {
            setSelected(ids);
            setProbe(null);
          }}
          onHover={setHovered}
        />
      )}
      <RankTable chart={chart} />
    </div>
  );
}
