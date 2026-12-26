import { useSyncExternalStore } from 'react';
import type { League } from '../../shared/types';
import { builtIn } from '../domain/league';
import { createLeagueStore } from './store';
import { SAVED } from '../saved';

const ANSWER_MS = 8000;

/** The server's league. The browser keeps the answer and only asks whether it changed. */
async function load(): Promise<unknown> {
  const response = await fetch(`${__API_ORIGIN__}/league`, {
    cache: 'no-cache',
    credentials: 'omit',
    signal: AbortSignal.timeout(ANSWER_MS),
  });
  if (!response.ok) throw new Error(`The server answered ${response.status}`);
  return response.json();
}

export const leagueStore = createLeagueStore({
  builtIn,
  load,
  read: () => localStorage.getItem(SAVED.league),
  write: (text) => localStorage.setItem(SAVED.league, text),
});

/** The latest league this device has. A screen using it follows a change by itself. */
export function useLeague(): League {
  return useSyncExternalStore(leagueStore.subscribe, leagueStore.league);
}
