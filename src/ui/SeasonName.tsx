import type { Season } from '../../shared/types';
import { seasonLabel } from '../domain/competitions';
import { useI18n } from '../i18n/context';

/** A season by its short name, in a line of a list. */
export function SeasonName({ season }: { season: Season }) {
  const { t } = useI18n();
  return (
    <>
      {t.competitionShort[season.competition]}{' '}
      <span className="num">{seasonLabel(season.year, season.competition)}</span>
    </>
  );
}
