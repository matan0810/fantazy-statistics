import { COMPETITION_IDS, type CompetitionId } from '../../shared/types';
import type { Strings } from './strings';

/** The competitions counted, in a few words: "All but Israel". */
export function countedText(active: readonly CompetitionId[], t: Strings): string {
  const left = COMPETITION_IDS.filter((id) => !active.includes(id));
  if (left.length === 0) return t.counted.all;
  if (active.length === 0) return t.counted.none;
  if (left.length === 1 && left[0]) return t.counted.without(t.competitionShort[left[0]]);
  return COMPETITION_IDS.filter((id) => active.includes(id))
    .map((id) => t.competitionShort[id])
    .join(' · ');
}
