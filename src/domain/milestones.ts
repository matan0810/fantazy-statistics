import type { League, Player, Season } from '../../shared/types';
import { ALL_COMPETITIONS, standings, type CompetitionFilter, type Placing } from './stats';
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

const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

/** Everyone's points as percent above the season's average; null when the season cannot tell. */
function levels(table: Placing[]): Map<number, number> | null {
  const points = table.map((p) => p.result.points).filter((p) => p !== null);
  if (table.length < FIELD_MIN || points.length < table.length) return null;
  const average = mean(points);
  return new Map(
    table.map((p) => [p.player.id, ((p.result.points ?? 0) / average - 1) * 100] as const),
  );
}

/** Every milestone of every player, in the order the seasons ended. */
export function milestones(league: League): Milestone[] {
  const past = new Map<number, { levels: number[]; seasons: number; year: number }>();
  const all: Milestone[] = [];
  for (const season of timeline(league)) {
    const table = standings(league, season);
    const now = levels(table);
    const last = Math.max(...table.map((p) => p.result.rank ?? 0));
    let jump: (Milestone & { kind: 'jump' }) | undefined;
    const rest: Milestone[] = [];
    for (const placing of table) {
      const { player, result } = placing;
      const own = past.get(player.id) ?? { levels: [], seasons: 0, year: season.year };
      const level = now?.get(player.id);
      // Praise for the last place would read as mockery.
      if (level !== undefined && result.rank !== last) {
        if (own.levels.length >= BEST_AFTER && level > Math.max(...own.levels))
          rest.push({ kind: 'best', placing, value: Math.round(level) });
        // The champion has the trophy already.
        if (own.levels.length > 0 && result.rank !== 1) {
          const [from, to] = [Math.round(mean(own.levels)), Math.round(level)];
          const value = to - from;
          if (value >= JUMP_MIN && value > (jump?.value ?? 0))
            jump = { kind: 'jump', placing, from, to, value };
        }
      }
      const away = season.year - own.year;
      if (away >= COMEBACK_YEARS) rest.push({ kind: 'comeback', placing, value: away });
      const seasons = own.seasons + 1;
      if (ROUND.has(seasons)) rest.push({ kind: 'seasons', placing, value: seasons });
      past.set(player.id, {
        levels: level === undefined ? own.levels : [...own.levels, level],
        seasons,
        year: season.year,
      });
    }
    if (jump) all.push(jump);
    all.push(...rest);
  }
  return all;
}

export const milestonesOfSeason = (league: League, season: Season) =>
  milestones(league).filter((m) => m.placing.season.id === season.id);

/** A figure and everyone who holds it: a tie hides no one. */
export interface Shared {
  players: Player[];
  value: number;
}

/** Whoever has the most, or undefined when nobody has any. */
export function most(players: Player[]): Shared | undefined {
  const count = new Map<Player, number>();
  for (const player of players) count.set(player, (count.get(player) ?? 0) + 1);
  const value = Math.max(0, ...count.values());
  return value > 0
    ? { value, players: [...count].filter(([, n]) => n === value).map(([player]) => player) }
    : undefined;
}

export interface Battle {
  ahead: Placing;
  behind: Placing;
  value: number;
}

export interface Progress {
  /** The jump of the latest season that had one. */
  latestJump: (Milestone & { kind: 'jump' }) | undefined;
  biggestJump: (Milestone & { kind: 'jump' }) | undefined;
  mostJumps: Shared | undefined;
  mostBests: Shared | undefined;
  /** The longest time away before playing again. */
  comeback: (Milestone & { kind: 'comeback' }) | undefined;
  /** The fewest points between two neighbours in a table, the race for the title aside. */
  battle: Battle | undefined;
}

export function progress(league: League, filter: CompetitionFilter = ALL_COMPETITIONS): Progress {
  const all = milestones(league).filter((m) => filter.has(m.placing.season.competition));
  const jumps = all.filter((m) => m.kind === 'jump');
  // On a tie, the later one.
  const greatest = <T extends { value: number }>(items: T[]) =>
    items.reduce<T | undefined>((a, b) => (a && a.value > b.value ? a : b), undefined);
  return {
    latestJump: jumps.at(-1),
    biggestJump: greatest(jumps),
    mostJumps: most(jumps.map((m) => m.placing.player)),
    mostBests: most(all.filter((m) => m.kind === 'best').map((m) => m.placing.player)),
    comeback: greatest(all.filter((m) => m.kind === 'comeback')),
    battle: battle(league, filter),
  };
}

function battle(league: League, filter: CompetitionFilter): Battle | undefined {
  let best: Battle | undefined;
  for (const season of timeline(league, filter)) {
    const table = standings(league, season).slice(1);
    table.forEach((ahead, i) => {
      const behind = table[i + 1];
      if (!behind || ahead.result.points === null || behind.result.points === null) return;
      const value = ahead.result.points - behind.result.points;
      if (!best || value <= best.value) best = { ahead, behind, value };
    });
  }
  return best;
}
