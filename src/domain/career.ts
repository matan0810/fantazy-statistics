import type { CompetitionId, League, Player, Result, Season } from '../../shared/types';
import { COMPETITIONS } from './competitions';
import { mean } from './numbers';
import { ALL_COMPETITIONS, seasonById, type CompetitionFilter, type PlayerValue } from './stats';

/** What a place on the podium is counted as, first to third. */
export const MEDAL_KINDS = [
  { key: 'titles', rank: 1 },
  { key: 'seconds', rank: 2 },
  { key: 'thirds', rank: 3 },
] as const;
export type MedalKind = (typeof MEDAL_KINDS)[number]['key'];

export type Medals = Record<MedalKind | 'podiums', number>;

export interface CompetitionCareer extends Medals {
  competition: CompetitionId;
  appearances: number;
  /** Seasons with known points, which the average and best are based on. */
  scoredSeasons: number;
  average: number | null;
  best: number | null;
  bestRank: number | null;
}

export interface HistoryEntry {
  season: Season;
  result: Result;
  field: number;
}

export interface Career extends Medals {
  player: Player;
  appearances: number;
  bestRank: number | null;
  byCompetition: CompetitionCareer[];
  /** Newest first. */
  history: HistoryEntry[];
}

function medals(results: Result[]): Medals {
  const count = (rank: number) => results.filter((r) => r.rank === rank).length;
  const titles = count(1);
  const seconds = count(2);
  const thirds = count(3);
  return { titles, seconds, thirds, podiums: titles + seconds + thirds };
}

function bestRank(results: Result[]): number | null {
  const ranks = results.map((r) => r.rank).filter((r) => r !== null);
  return ranks.length ? Math.min(...ranks) : null;
}

export function career(
  league: League,
  player: Player,
  filter: CompetitionFilter = ALL_COMPETITIONS,
): Career {
  const history = league.results
    .filter((r) => r.player === player.id)
    .flatMap((result): HistoryEntry[] => {
      const season = seasonById(league, result.season);
      if (!season || !filter.has(season.competition)) return [];
      const field = league.results.filter((r) => r.season === season.id).length;
      return [{ season, result, field }];
    });
  const results = history.map((h) => h.result);
  return {
    player,
    appearances: results.length,
    bestRank: bestRank(results),
    byCompetition: COMPETITIONS.map((c) =>
      inCompetition(
        c.id,
        history.filter((h) => h.season.competition === c.id).map((h) => h.result),
      ),
    ).filter((c) => c.appearances > 0),
    history: history.sort(
      (a, b) =>
        b.season.year - a.season.year || a.season.competition.localeCompare(b.season.competition),
    ),
    ...medals(results),
  };
}

function inCompetition(competition: CompetitionId, results: Result[]): CompetitionCareer {
  const scored = results.map((r) => r.points).filter((p) => p !== null);
  return {
    competition,
    appearances: results.length,
    scoredSeasons: scored.length,
    average: scored.length ? Math.round(mean(scored)) : null,
    best: scored.length ? Math.max(...scored) : null,
    bestRank: bestRank(results),
    ...medals(results),
  };
}

/** Titles first, then seconds, thirds and fewer seasons. */
export function byMedals(a: Career, b: Career): number {
  return (
    b.titles - a.titles ||
    b.seconds - a.seconds ||
    b.thirds - a.thirds ||
    a.appearances - b.appearances ||
    a.player.id - b.player.id
  );
}

/** Everyone with at least one season, by titles, then seconds, thirds, fewer seasons. */
export function medalTable(league: League, filter: CompetitionFilter = ALL_COMPETITIONS): Career[] {
  return league.players
    .map((p) => career(league, p, filter))
    .filter((c) => c.appearances > 0)
    .sort(byMedals);
}

/** Whoever finished the most in one place; on a tie, in fewer seasons. */
export function mostPlaced(table: Career[], place: MedalKind): PlayerValue | undefined {
  const best = [...table].sort((a, b) => b[place] - a[place] || a.appearances - b.appearances)[0];
  return best && best[place] > 0 ? { player: best.player, value: best[place] } : undefined;
}
