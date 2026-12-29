import type { League, Season } from '../../shared/types';
import { mean, top } from './numbers';
import { standings, type Placing } from './stats';
import { timeline } from './timeline';

/**
 * What a season was to someone who did not win it: a jump, a personal best, a return, a round
 * number of seasons. Measured against the player's own past, never against another player.
 */
export type Milestone = { placing: Placing } & (
  | {
      kind: 'jump';
      /** The player's usual level before, and the level now: percent above the season's average. */
      from: number;
      to: number;
      value: number;
    }
  | { kind: 'best'; value: number }
  /** Years since the season before. */
  | { kind: 'comeback'; value: number }
  /** Which season of theirs this is. */
  | { kind: 'seasons'; value: number }
);

/** Seasons of fewer players say little of how well one played. */
export const FIELD_MIN = 4;
/** A smaller gain than this is chance, not a jump. */
export const JUMP_MIN = 3;
/** A personal best needs a past to beat. */
export const BEST_AFTER = 2;
export const COMEBACK_YEARS = 3;
const ROUND = new Set([5, 10, 20, 30, 40, 50]);

/** Everyone's points as percent above the season's average; null when the season cannot tell. */
function levels(table: Placing[]): Map<number, number> | null {
  const points = table.map((p) => p.result.points).filter((p) => p !== null);
  if (table.length < FIELD_MIN || points.length < table.length) return null;
  const average = mean(points);
  return new Map(
    table.map((p) => [p.player.id, ((p.result.points ?? 0) / average - 1) * 100] as const),
  );
}

/** What a player had behind them before a season. */
interface Past {
  levels: number[];
  seasons: number;
  year: number;
}

/** How well a season was played, against the player's own seasons before it. */
function praise(placing: Placing, level: number, before: number[]): Milestone[] {
  const found: Milestone[] = [];
  // The champion has the trophy already.
  if (before.length > 0 && placing.result.rank !== 1) {
    const [from, to] = [Math.round(mean(before)), Math.round(level)];
    if (to - from >= JUMP_MIN) found.push({ kind: 'jump', placing, from, to, value: to - from });
  }
  if (before.length >= BEST_AFTER && level > Math.max(...before))
    found.push({ kind: 'best', placing, value: Math.round(level) });
  return found;
}

/** Every milestone of every player, in the order the seasons ended. A season has one jump at most. */
export function milestones(league: League): Milestone[] {
  const past = new Map<number, Past>();
  return timeline(league).flatMap((season) => {
    const table = standings(league, season);
    const now = levels(table);
    const last = Math.max(...table.map((p) => p.result.rank ?? 0));
    const found = table.flatMap((placing) => {
      const { player, result } = placing;
      const before = past.get(player.id) ?? { levels: [], seasons: 0, year: season.year };
      const level = now?.get(player.id);
      const seasons = before.seasons + 1;
      const away = season.year - before.year;
      past.set(player.id, {
        levels: level === undefined ? before.levels : [...before.levels, level],
        seasons,
        year: season.year,
      });
      const own: Milestone[] =
        // Praise for the last place would read as mockery.
        level === undefined || result.rank === last ? [] : praise(placing, level, before.levels);
      if (away >= COMEBACK_YEARS) own.push({ kind: 'comeback', placing, value: away });
      if (ROUND.has(seasons)) own.push({ kind: 'seasons', placing, value: seasons });
      return own;
    });
    const jump = top(
      found.filter((m) => m.kind === 'jump'),
      (m) => m.value,
    );
    return [...(jump ? [jump] : []), ...found.filter((m) => m.kind !== 'jump')];
  });
}

export const milestonesOfSeason = (league: League, season: Season) =>
  milestones(league).filter((m) => m.placing.season.id === season.id);
