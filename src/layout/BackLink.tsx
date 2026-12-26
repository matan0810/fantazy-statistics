import type { League } from '../../shared/types';
import { parseRoute, routeHash, type Route } from '../domain/routes';
import { seasonById } from '../domain/stats';
import { opensElsewhere } from '../hooks/useRoute';
import type { Origin } from '../hooks/historyEntry';
import { useI18n } from '../i18n/context';
import { pageName } from '../i18n/pageName';
import { useLeague } from '../league';
import { ChevronIcon } from '../ui/icons';
import styles from './BackLink.module.css';

/** The pages that lead to a player, a season or a duel from the middle of something else. */
const LEFT_IN_THE_MIDDLE = new Set<Route['name']>([
  'home',
  'season',
  'player',
  'records',
  'duel',
  'lines',
]);

/** The list a page belongs to: the way back when it was not reached from the middle of another. */
function listOf(route: Route, league: League): Route | null {
  if (route.name === 'player') return { name: 'players' };
  if (route.name !== 'season') return null;
  const season = seasonById(league, route.id);
  return season ? { name: 'seasons', competition: season.competition, id: season.id } : null;
}

/**
 * The way out of a player, a season or a duel: back to the very place the reader came from, or to
 * the list when they came from it, or straight to this address.
 */
export function BackLink({ route, origin }: { route: Route; origin: Origin }) {
  const { t, name } = useI18n();
  const league = useLeague();
  const list = listOf(route, league);
  if (!list && route.name !== 'duel') return null;
  const from = parseRoute(origin.hash, league);
  const returns =
    origin.steps > 0 && (LEFT_IN_THE_MIDDLE.has(from.name) || from.name === list?.name);
  const to = returns ? from : list;
  if (!to) return null;
  return (
    <nav className={styles.bar} aria-label={t.wayBack}>
      <a
        className={styles.back}
        href={routeHash(to)}
        onClick={(e) => {
          if (!returns || opensElsewhere(e)) return;
          e.preventDefault();
          window.history.go(-origin.steps);
        }}
      >
        <ChevronIcon back />
        {t.backTo(pageName(to, league, t, name))}
      </a>
    </nav>
  );
}
