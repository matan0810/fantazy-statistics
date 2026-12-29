import type { CompetitionId, League, Player } from '../../shared/types';
import { medalTable, type Career } from './career';
import { COMPETITIONS } from './competitions';
import { round1, top } from './numbers';
import {
  ALL_COMPETITIONS,
  champions,
  type ChampionEntry,
  type CompetitionFilter,
  type Placing,
  type PlayerValue,
} from './stats';

export interface Streak extends PlayerValue {
  competition: CompetitionId;
}

export interface Records {
  mostTitles: PlayerValue | undefined;
  /** Everyone who played the most: on a tie, all of them. */
  mostSeasons: { players: Player[]; value: number } | undefined;
  /** Most titles in a row within one competition. */
  longestStreak: Streak | undefined;
  /** Largest gap between first and second, relative to second (percent). */
  biggestWin: { placing: Placing; runnerUp: Placing; value: number } | undefined;
}

export function records(league: League, filter: CompetitionFilter = ALL_COMPETITIONS): Records {
  const table = medalTable(league, filter);
  const rolls = COMPETITIONS.filter((c) => filter.has(c.id)).map((c) => champions(league, c.id));
  const leader = table[0];
  return {
    mostTitles: leader?.titles ? { player: leader.player, value: leader.titles } : undefined,
    mostSeasons: mostSeasons(table),
    longestStreak: top(
      rolls.flatMap(streaks).filter((s) => s.value >= 2),
      (s) => s.value,
    ),
    biggestWin: biggestWin(rolls.flat()),
  };
}

function mostSeasons(table: Career[]): Records['mostSeasons'] {
  const value = Math.max(0, ...table.map((c) => c.appearances));
  const players = table.filter((c) => c.appearances === value).map((c) => c.player);
  return players.length ? { players, value } : undefined;
}

/** For every title of one competition, oldest first, how many in a row it was. */
function streaks(roll: ChampionEntry[]): Streak[] {
  const runs: Streak[] = [];
  for (const { season, champion } of [...roll].reverse()) {
    const last = runs.at(-1);
    const again = last?.player.id === champion.player.id;
    runs.push({
      player: champion.player,
      value: again ? last.value + 1 : 1,
      competition: season.competition,
    });
  }
  return runs;
}

function biggestWin(roll: ChampionEntry[]): Records['biggestWin'] {
  const races = roll.flatMap(({ champion, runnerUp, margin }) =>
    margin !== null && runnerUp?.result.points
      ? [{ placing: champion, runnerUp, value: (margin / runnerUp.result.points) * 100 }]
      : [],
  );
  const best = top(races, (r) => r.value);
  return best && { ...best, value: round1(best.value) };
}
