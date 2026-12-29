import { parseRoute, routeHash, type Route } from '../domain/routes';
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
  'seasons',
  'season',
  'player',
  'records',
  'duel',
  'lines',
]);

const PLAYERS: Route = { name: 'players' };

/**
 * The way out of a player, a season or a duel: back to the very place the reader came from. A
 * player reached from the list, or straight by the address, has the way to the list; a season is
 * shown in its list already.
 */
export function BackLink({ route, origin }: { route: Route; origin: Origin }) {
  const { t, name } = useI18n();
  const league = useLeague();
  if (route.name !== 'player' && route.name !== 'season' && route.name !== 'duel') return null;
  const list = route.name === 'player' ? PLAYERS : null;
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
