import type { League } from '../../shared/types';

/** The ids of the seasons this device has opened, from storage; undefined when unreadable. */
export function readOpened(stored: unknown): number[] | undefined {
  return Array.isArray(stored) && stored.length <= 1000
    ? stored.filter((id): id is number => Number.isInteger(id) && id > 0)
    : undefined;
}

/** What a device that kept nothing counts as opened: all but the season entered last. */
export function openedBefore(league: League): number[] {
  const newest = Math.max(...league.seasons.map((s) => s.id));
  return league.seasons.map((s) => s.id).filter((id) => id !== newest);
}
