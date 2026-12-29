import type { CompetitionId, League, Player, Season } from '../../shared/types';
import { seasonsOf } from './stats';

export interface RankPoint {
  /** Position of the season on the time axis (0 = oldest). */
  index: number;
  season: Season;
  rank: number;
  field: number;
  points: number | null;
}

export interface RankLine {
  player: Player;
  points: RankPoint[];
  titles: number;
}

export interface RankChart {
  competition: CompetitionId;
  /** Oldest first. */
  seasons: Season[];
  /** Largest field: the bottom of the rank axis. */
  maxRank: number;
  lines: RankLine[];
}

/** One line per player through every season of a competition, by final rank. */
export function rankChart(league: League, competition: CompetitionId): RankChart {
  const seasons = seasonsOf(league, competition).reverse();
  const tables = seasons.map((s) => league.results.filter((r) => r.season === s.id));
  const lines = league.players
    .map((player): RankLine => {
      const points = seasons.flatMap((season, index): RankPoint[] => {
        const table = tables[index] ?? [];
        const own = table.find((r) => r.player === player.id);
        if (typeof own?.rank !== 'number') return [];
        return [{ index, season, rank: own.rank, field: table.length, points: own.points }];
      });
      return { player, points, titles: points.filter((p) => p.rank === 1).length };
    })
    .filter((l) => l.points.length > 0)
    .sort((a, b) => b.titles - a.titles || b.points.length - a.points.length);
  const maxRank = Math.max(1, ...lines.flatMap((l) => l.points.map((p) => p.rank)));
  return { competition, seasons, maxRank, lines };
}
