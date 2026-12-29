import type { League, Season } from '../../shared/types';
import { byMedals, career, medalTable, type Career } from './career';
import { ALL_COMPETITIONS, summarize, type CompetitionFilter, type Placing } from './stats';
import { timeline } from './timeline';

export interface MedalFrame {
  season: Season;
  champion: Placing | undefined;
  /** Everyone in today's table, as they stood after the season; the yet to come are last. */
  rows: Career[];
}

/** The medal table after each season, oldest first. The last frame is today's table. */
export function medalHistory(
  league: League,
  filter: CompetitionFilter = ALL_COMPETITIONS,
): MedalFrame[] {
  const seasons = timeline(league, filter);
  const everyone = medalTable(league, filter).map((row) => row.player);
  return seasons.map((season, i) => {
    const played = new Set(seasons.slice(0, i + 1).map((s) => s.id));
    const then: League = { ...league, results: league.results.filter((r) => played.has(r.season)) };
    return {
      season,
      champion: summarize(league, season).champion,
      rows: everyone
        .map((player) => career(then, player, filter))
        .sort((a, b) => Number(b.appearances > 0) - Number(a.appearances > 0) || byMedals(a, b)),
    };
  });
}
