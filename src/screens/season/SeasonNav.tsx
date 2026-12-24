import { useEffect } from 'react';
import type { Season } from '../../../shared/types';
import { seasonLabel } from '../../domain/competitions';
import { routeHash } from '../../domain/routes';
import { seasonsOf } from '../../domain/stats';
import { navigate } from '../../hooks/useRoute';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import { ChevronIcon } from '../../ui/icons';
import styles from './SeasonNav.module.css';

/**
 * Back to the list, and the seasons beside this one in its order: the newer one before, the
 * older one after. The arrow keys point the same way.
 */
export function SeasonNav({ season }: { season: Season }) {
  const { t, language } = useI18n();
  const league = useLeague();
  const seasons = seasonsOf(league, season.competition);
  const at = seasons.findIndex((s) => s.id === season.id);
  const later = seasons[at - 1];
  const earlier = seasons[at + 1];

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
      const next = e.key === after ? earlier : e.key === before ? later : undefined;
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
    <nav className={styles.nav} aria-label={t.nav.seasons}>
      <a href={routeHash({ name: 'seasons', competition: season.competition })}>
        <ChevronIcon back />
        {t.allSeasons}
      </a>
      <span className={styles.beside}>
        {later && (
          <a
            href={routeHash({ name: 'season', id: later.id })}
            aria-label={`${t.later}: ${label(later)}`}
          >
            <ChevronIcon back />
            <span className="num">{label(later)}</span>
          </a>
        )}
        {earlier && (
          <a
            href={routeHash({ name: 'season', id: earlier.id })}
            aria-label={`${t.earlier}: ${label(earlier)}`}
          >
            <span className="num">{label(earlier)}</span>
            <ChevronIcon />
          </a>
        )}
      </span>
    </nav>
  );
}
