import { COMPETITION_IDS, type CompetitionId } from '../../shared/types';
import type { Strings } from './strings';

/** The competitions counted, by name: what is counted, never what is not. */
export function countedText(active: readonly CompetitionId[], t: Strings): string {
  if (COMPETITION_IDS.every((id) => active.includes(id))) return t.counted.all;
  if (active.length === 0) return t.counted.none;
  return COMPETITION_IDS.filter((id) => active.includes(id))
    .map((id) => t.competitionShort[id])
    .join(' · ');
}
