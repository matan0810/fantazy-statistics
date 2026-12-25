import { useEffect, useState } from 'react';

const SEASON_MS = 1100;

export interface MedalHistory {
  /** The season shown; the last one is today's table. */
  index: number;
  playing: boolean;
  toggle: () => void;
  seek: (index: number) => void;
}

/** Plays a number of seasons from the first to the last, a season at a time, at once. */
export function useMedalHistory(count: number): MedalHistory {
  const last = Math.max(0, count - 1);
  const [at, setAt] = useState(0);
  const [running, setRunning] = useState(true);
  const index = Math.min(at, last);
  const playing = running && index < last;

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setAt(index + 1), SEASON_MS);
    return () => clearTimeout(timer);
  }, [playing, index]);

  return {
    index,
    playing,
    toggle: () => {
      if (!playing && index === last) setAt(0);
      setRunning(!playing);
    },
    seek: (next) => {
      setRunning(false);
      setAt(next);
    },
  };
}
