import { useEffect, useMemo, useState } from 'react';
import type { League } from '../../shared/types';
import { medalHistory, type MedalFrame } from '../domain/medalHistory';
import type { CompetitionFilter } from '../domain/stats';

const SEASON_MS = 1100;
/** How long the last season stays before the history closes by itself. */
const END_MS = 2600;

export interface MedalHistory {
  frames: MedalFrame[];
  /** The season shown; the last one is today's table. */
  index: number;
  /** The history was opened; until then the table is today's and nothing moves it. */
  open: boolean;
  playing: boolean;
  toggle: () => void;
  seek: (index: number) => void;
  /** Back to today's table. */
  close: () => void;
}

/** Plays the medal table from the first season to today, a season at a time. */
export function useMedalHistory(league: League, filter: CompetitionFilter): MedalHistory {
  const frames = useMemo(() => medalHistory(league, filter), [league, filter]);
  const last = Math.max(0, frames.length - 1);
  // null is closed: today's table, also when a season is added or the competitions change.
  const [at, setAt] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const index = Math.min(at ?? last, last);
  const playing = running && index < last;

  const close = () => {
    setRunning(false);
    setAt(null);
  };

  useEffect(() => {
    if (!running) return;
    const timer = playing
      ? setTimeout(() => setAt(index + 1), SEASON_MS)
      : setTimeout(close, END_MS);
    return () => clearTimeout(timer);
  }, [running, playing, index]);

  return {
    frames,
    index,
    open: at !== null,
    playing,
    toggle: () => {
      if (!playing && index === last) setAt(0);
      setRunning(!playing);
    },
    seek: (next) => {
      setRunning(false);
      setAt(next);
    },
    close,
  };
}
