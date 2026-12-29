import { useSyncExternalStore } from 'react';
import type { League } from '../../shared/types';
import { builtIn } from '../domain/league';
import { SAVED } from '../saved';
import { askOpen } from '../server';
import { createLeagueStore } from './store';

export const leagueStore = createLeagueStore({
  builtIn,
  load: () => askOpen('/league'),
  read: () => localStorage.getItem(SAVED.league),
  write: (text) => localStorage.setItem(SAVED.league, text),
});

/** The latest league this device has. A screen using it follows a change by itself. */
export function useLeague(): League {
  return useSyncExternalStore(leagueStore.subscribe, leagueStore.league);
}
