import type { Season } from '../../shared/types';
import { seasonLabel } from '../domain/competitions';
import type { Strings } from './strings';

/** A season by its whole name: the competition and the year. */
export const seasonTitle = (t: Strings, s: Pick<Season, 'competition' | 'year'>) =>
  `${t.competition[s.competition]} ${seasonLabel(s.year, s.competition)}`;
