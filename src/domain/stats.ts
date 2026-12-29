import { COMPETITIONS, competition } from './competitions';
import { mean } from './numbers';
import type { CompetitionId, League, Player, Result, Season } from '../../shared/types';

/**
 * What the site shows of a season, derived from the League alone: no React, no DOM. A player's
 * years are in career.ts, and what both add up to in records.ts, feats.ts and stories.ts.
 *
 * Points are only ever compared within one competition. Each competition has a
 * different number of game weeks, so across competitions we use titles, podiums and
 * per-competition averages, never raw points.
 */

export type CompetitionFilter = ReadonlySet<CompetitionId>;
export const ALL_COMPETITIONS: CompetitionFilter = new Set(COMPETITIONS.map((c) => c.id));

export interface Placing {
  season: Season;
  player: Player;
  result: Result;
  /** Points behind first place; null for first place or when points are unknown. */
  gap: number | null;
}

const byRank = (a: Result, b: Result) => (a.rank ?? Infinity) - (b.rank ?? Infinity);

export function seasonById(league: League, id: number): Season | undefined {
  return league.seasons.find((s) => s.id === id);
}

export function playerById(league: League, id: number): Player | undefined {
  return league.players.find((p) => p.id === id);
}

function playerOf(league: League, id: number): Player {
  const player = playerById(league, id);
  if (!player) throw new Error(`Unknown player ${id}`);
  return player;
}

/** Seasons of one competition, newest first. */
export function seasonsOf(league: League, competition: CompetitionId): Season[] {
  return league.seasons
    .filter((s) => s.competition === competition)
    .sort((a, b) => b.year - a.year);
}

/** The year the league began: a 15/16 season is stored by the year it ended, 2016. */
export function firstYear(league: League): number {
  return Math.min(
    ...league.seasons.map((s) => (competition(s.competition).spansTwoYears ? s.year - 1 : s.year)),
  );
}

export function latestSeason(league: League, competition: CompetitionId): Season | undefined {
  return seasonsOf(league, competition)[0];
}

/** The final table of a season, best rank first (unknown ranks last). */
export function standings(league: League, season: Season): Placing[] {
  const results = league.results.filter((r) => r.season === season.id).sort(byRank);
  const top = results[0]?.points ?? null;
  return results.map((result, i) => ({
    season,
    player: playerOf(league, result.player),
    result,
    gap: i === 0 || top === null || result.points === null ? null : top - result.points,
  }));
}

/** Who took a place that is on record, first to last. */
export const ranked = (league: League, season: Season): Placing[] =>
  standings(league, season).filter((p) => p.result.rank !== null);

export interface SeasonSummary {
  standings: Placing[];
  champion: Placing | undefined;
  runnerUp: Placing | undefined;
  /** Points between first and second, when both are known. */
  margin: number | null;
  average: number | null;
}

export function summarize(league: League, season: Season): SeasonSummary {
  const table = standings(league, season);
  const [first, second] = table;
  const points = table.map((p) => p.result.points).filter((p) => p !== null);
  return {
    standings: table,
    champion: first?.result.rank === 1 ? first : undefined,
    runnerUp: second,
    margin:
      first?.result.points != null && second?.result.points != null
        ? first.result.points - second.result.points
        : null,
    average: points.length ? Math.round(mean(points)) : null,
  };
}

export interface ChampionEntry {
  season: Season;
  champion: Placing;
  runnerUp: Placing | undefined;
  margin: number | null;
}

/** Every champion of a competition, newest first. */
export function champions(league: League, competition: CompetitionId): ChampionEntry[] {
  return seasonsOf(league, competition).flatMap((season) => {
    const { champion, runnerUp, margin } = summarize(league, season);
    return champion ? [{ season, champion, runnerUp, margin }] : [];
  });
}

export interface PlayerValue {
  player: Player;
  value: number;
}
