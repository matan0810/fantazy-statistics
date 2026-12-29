import { useMemo, useSyncExternalStore } from 'react';
import { COMPETITION_IDS, type CompetitionId } from '../../shared/types';
import { SAVED } from '../saved';
import { readStored } from './storage';

// Keys keep the site's first name, so visitors' saved choices survive the rename.
const KEY = SAVED.recordsFilter;
/** The Israeli league is a full-year season, so it is not counted unless chosen. */
export const DEFAULT_COMPETITIONS: readonly CompetitionId[] = ['ucl', 'world-cup', 'euro'];

/** Keeps only known competitions, in display order; anything unreadable is the default. */
export function readFilter(stored: unknown): CompetitionId[] {
  if (!Array.isArray(stored)) return [...DEFAULT_COMPETITIONS];
  return COMPETITION_IDS.filter((id) => stored.includes(id));
}

// One for the whole page: the menu that changes it lies over the figures that follow it.
let chosen: CompetitionId[] | null = null;
const listeners = new Set<() => void>();

function current(): CompetitionId[] {
  if (chosen) return chosen;
  try {
    chosen = readStored(localStorage.getItem(KEY), [...DEFAULT_COMPETITIONS], readFilter);
  } catch {
    chosen = [...DEFAULT_COMPETITIONS];
  }
  return chosen;
}

function choose(next: CompetitionId[]) {
  chosen = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Remembering is best-effort; the page still changes.
  }
  listeners.forEach((changed) => changed());
}

function subscribe(changed: () => void) {
  listeners.add(changed);
  return () => listeners.delete(changed);
}

/**
 * The competitions counted in the medal table and the records, chosen in the menu and
 * remembered. It may be empty: then nothing is counted.
 */
export function useCompetitionFilter() {
  const active = useSyncExternalStore(subscribe, current);
  const filter = useMemo(() => new Set(active), [active]);
  const toggle = (id: CompetitionId) =>
    choose(active.includes(id) ? active.filter((x) => x !== id) : [...active, id]);
  const reset = () => choose([...DEFAULT_COMPETITIONS]);
  return { active, filter, toggle, reset };
}
