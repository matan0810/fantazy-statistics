import { useMemo, useSyncExternalStore } from 'react';
import { COMPETITION_IDS, type CompetitionId } from '../../shared/types';
import { SAVED } from '../saved';
import { signal } from '../signal';
import { keep, load } from '../storage';

/** The Israeli league is a full-year season, so it is not counted unless chosen. */
export const DEFAULT_COMPETITIONS: readonly CompetitionId[] = ['ucl', 'world-cup', 'euro'];

/** Keeps only known competitions, in display order; anything unreadable is the default. */
export function readFilter(stored: unknown): CompetitionId[] {
  if (!Array.isArray(stored)) return [...DEFAULT_COMPETITIONS];
  return COMPETITION_IDS.filter((id) => stored.includes(id));
}

// One for the whole page: the menu that changes it lies over the figures that follow it.
let chosen: CompetitionId[] | null = null;
const changed = signal();

const current = () => (chosen ??= load(SAVED.recordsFilter, [...DEFAULT_COMPETITIONS], readFilter));

function choose(next: CompetitionId[]) {
  chosen = next;
  keep(SAVED.recordsFilter, next);
  changed.tell();
}

/**
 * The competitions counted in the medal table and the records, chosen in the header and
 * remembered. It may be empty: then nothing is counted.
 */
export function useCompetitionFilter() {
  const active = useSyncExternalStore(changed.subscribe, current);
  const filter = useMemo(() => new Set(active), [active]);
  const toggle = (id: CompetitionId) =>
    choose(active.includes(id) ? active.filter((x) => x !== id) : [...active, id]);
  const reset = () => choose([...DEFAULT_COMPETITIONS]);
  return { active, filter, toggle, reset };
}
