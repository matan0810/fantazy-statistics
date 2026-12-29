import type { HistoryEntry } from './career';

/** A team name a player used, with the season it did best in. */
export type NamedEntry = HistoryEntry & { team: string };

/** One name, however it was typed. */
export const teamKey = (team: string) => team.trim().toLowerCase();

const placeOf = (entry: HistoryEntry) => entry.result.rank ?? Infinity;

/**
 * Every team name in a player's history, once each, in the history's order. A name used again,
 * even in other letter case, is one name: it stands where its best season does.
 */
export function teamNames(history: readonly HistoryEntry[]): NamedEntry[] {
  const named = history.flatMap((entry) =>
    entry.result.team ? [{ ...entry, team: entry.result.team }] : [],
  );
  const best = new Map<string, NamedEntry>();
  for (const entry of named) {
    const key = teamKey(entry.team);
    const known = best.get(key);
    if (!known || placeOf(entry) < placeOf(known)) best.set(key, entry);
  }
  return named.filter((entry) => best.get(teamKey(entry.team)) === entry);
}
