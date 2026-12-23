import type { CompetitionId, League, Season } from '../../shared/types';
import { ALL_COMPETITIONS, type CompetitionFilter } from './stats';

/** The order a year's competitions end in: the leagues in spring, the tournaments after them. */
const ORDER: Record<CompetitionId, number> = { 'ligat-haal': 0, ucl: 1, euro: 2, 'world-cup': 3 };

/** Every season of the chosen competitions in the order they ended, oldest first. */
export function timeline(league: League, filter: CompetitionFilter = ALL_COMPETITIONS): Season[] {
  return league.seasons
    .filter((s) => filter.has(s.competition))
    .sort((a, b) => a.year - b.year || ORDER[a.competition] - ORDER[b.competition] || a.id - b.id);
}
