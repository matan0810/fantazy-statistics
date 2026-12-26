import type { Milestone } from '../domain/milestones';
import type { Strings } from './strings';

/** A milestone in two or three words, as it stands beside a name. */
export function milestoneName(m: Milestone, t: Strings): string {
  switch (m.kind) {
    case 'jump':
      return t.latestJump;
    case 'best':
      return t.personalBest;
    case 'comeback':
      return t.comebackValue(m.value);
    case 'seasons':
      return t.nthSeason(m.value);
  }
}
