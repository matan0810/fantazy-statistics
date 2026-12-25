import { parseRoute, type Route } from '../domain/routes';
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
const LANDINGS = new Set<Route['name']>(['season', 'player', 'duel']);

/**
 * Says where the reader came from, on a page they landed on from another one, and returns them
 * to the very place. From the room's own list it says nothing: the lit room already does.
 */
export function BackLink({ route, origin }: { route: Route; origin: Origin }) {
  const { t, name } = useI18n();
  const league = useLeague();
  const from = parseRoute(origin.hash, league);
  if (!origin.steps || !LANDINGS.has(route.name) || !LEFT_IN_THE_MIDDLE.has(from.name)) return null;
  return (
    <nav className={styles.bar} aria-label={t.wayBack}>
      <a
        className={styles.back}
        href={origin.hash || '#/'}
        onClick={(e) => {
          if (opensElsewhere(e)) return;
          e.preventDefault();
          window.history.go(-origin.steps);
        }}
      >
        <ChevronIcon back />
        {t.backTo(pageName(from, league, t, name))}
      </a>
    </nav>
  );
}
