import { useEffect } from 'react';
import type { Season } from '../../../shared/types';
import { seasonLabel } from '../../domain/competitions';
import { routeHash } from '../../domain/routes';
import { navigate } from '../../hooks/useRoute';
import { useI18n } from '../../i18n/context';
import { ChevronIcon } from '../../ui/icons';
import styles from './SeasonNav.module.css';

interface Props {
  earlier: Season | undefined;
  later: Season | undefined;
}

/**
 * The seasons on either side of this one's year, in the order time is read: the earlier one at
 * the start, the later one at the end. The arrow keys point the same way.
 */
export function SeasonNav({ earlier, later }: Props) {
  const { t, language } = useI18n();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        (e.target as HTMLElement).closest('input, textarea, dialog')
      )
        return;
      const [before, after] =
        language === 'he' ? ['ArrowRight', 'ArrowLeft'] : ['ArrowLeft', 'ArrowRight'];
      const next = e.key === after ? later : e.key === before ? earlier : undefined;
      if (next) {
        e.preventDefault();
        navigate({ name: 'season', id: next.id });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [earlier, later, language]);

  const label = (s: Season) => seasonLabel(s.year, s.competition);
  return (
    <nav className={styles.nav} aria-label={t.besideSeasons}>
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
