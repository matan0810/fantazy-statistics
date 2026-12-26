import { useCallback, useEffect, useState } from 'react';
import { openedBefore, readOpened } from '../domain/opened';
import { useLeague } from '../league';
import { useLocalStorage } from './useLocalStorage';
import { useMediaQuery } from './useMediaQuery';
import { SAVED } from '../saved';

// Keys keep the site's first name, like every other saved choice.
const KEY = SAVED.opened;
/** The whole ceremony; its parts are timed in Podium.module.css. */
const CEREMONY_MS = 6400;

/**
 * Whether a season's podium is being revealed: the first time this device opens a season that
 * is new to it, and again on request. A press anywhere, or a key, ends it.
 */
export function usePodiumReveal(season: number, places: number) {
  const league = useLeague();
  const still = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [stored, setStored] = useLocalStorage<number[] | null>(KEY, null, readOpened);
  const [again, setAgain] = useState<number | null>(null);
  const opened = stored ?? openedBefore(league);
  // Fewer than three on record is no ceremony.
  const canReveal = places === 3 && !still;
  const revealing = canReveal && (again === season || !opened.includes(season));

  const end = useCallback(() => {
    setAgain(null);
    if (!opened.includes(season)) setStored([...opened, season]);
  }, [opened, season, setStored]);

  useEffect(() => {
    if (!revealing) return;
    const timer = setTimeout(end, CEREMONY_MS);
    // Listening starts after the press that asked for the ceremony is over.
    const listen = setTimeout(() => {
      document.addEventListener('click', end);
      document.addEventListener('keydown', end);
    });
    return () => {
      clearTimeout(timer);
      clearTimeout(listen);
      document.removeEventListener('click', end);
      document.removeEventListener('keydown', end);
    };
  }, [revealing, end]);

  return { canReveal, revealing, reveal: () => setAgain(season) };
}
