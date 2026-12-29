import type { Season } from '../../../shared/types';
import { seasonLabel } from '../../domain/competitions';
import { routeHash } from '../../domain/routes';
import { useI18n } from '../../i18n/context';
import { ChevronIcon } from '../../ui/icons';
import styles from './SeasonNav.module.css';

interface Props {
  earlier: Season | undefined;
  later: Season | undefined;
}

/** The seasons on either side of this one's year: the earlier one is on the left. */
export function SeasonNav({ earlier, later }: Props) {
  const { t } = useI18n();
  const label = (s: Season) => seasonLabel(s.year, s.competition);
  return (
    <nav className={styles.nav} dir="ltr" aria-label={t.besideSeasons}>
      {earlier && (
        <a
          href={routeHash({ name: 'season', id: earlier.id })}
          aria-label={`${t.earlier}: ${label(earlier)}`}
        >
          <ChevronIcon back />
          <span className="num">{label(earlier)}</span>
        </a>
      )}
      {later && (
        <a
          className={styles.later}
          href={routeHash({ name: 'season', id: later.id })}
          aria-label={`${t.later}: ${label(later)}`}
        >
          <span className="num">{label(later)}</span>
          <ChevronIcon />
        </a>
      )}
    </nav>
  );
}
