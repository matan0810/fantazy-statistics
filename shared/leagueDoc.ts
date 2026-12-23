import { isObject, parseLeague, type RawLeague } from './parse.ts';
import type { League } from './types.ts';

/** The league as the server sends it and a device keeps it, with the number of its last change. */
export interface LeagueDoc {
  revision: number;
  league: League;
}

/** Checks the whole document; throws on anything the site could not show. */
export function parseLeagueDoc(raw: unknown): LeagueDoc {
  if (!isObject(raw)) throw new Error('Invalid data: the league is not an object');
  const { revision, players, seasons, results, proofs } = raw;
  if (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 1)
    throw new Error('Invalid data: revision');
  const league = parseLeague({ players, seasons, results, proofs });
  // A screen with no champion to name has nothing to show.
  if (!league.players.length || !league.seasons.length)
    throw new Error('Invalid data: an empty league');
  return { revision, league };
}

/** A league in the form of the data files and the server's answer: `pointsLost` only when true. */
export function toRaw(league: League): RawLeague & { seasons: object[]; proofs: object } {
  return {
    players: league.players,
    seasons: league.seasons.map(({ pointsLost, ...s }) => (pointsLost ? { ...s, pointsLost } : s)),
    results: league.results,
    proofs: Object.fromEntries(league.proofs),
  };
}
