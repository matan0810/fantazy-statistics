import { seasonLabel } from '../../domain/competitions';
import { routeHash } from '../../domain/routes';
import type { HistoryEntry } from '../../domain/career';
import { teamNames } from '../../domain/teamNames';
import { useI18n } from '../../i18n/context';
import styles from './TeamNames.module.css';
import { PeekLink } from '../../peek/PeekLink';

/** Every team name the player has used, larger the better it finished. Each opens its season. */
export function TeamNames({ history }: { history: HistoryEntry[] }) {
  const { t } = useI18n();
  return (
    <ul className={styles.names}>
      {teamNames(history).map(({ season, result, team }) => (
        <li key={season.id}>
          <PeekLink
            href={routeHash({ name: 'season', id: season.id })}
            data-place={result.rank ?? undefined}
            title={`${t.competition[season.competition]} ${seasonLabel(season.year, season.competition)}`}
          >
            <bdi>{team}</bdi>
          </PeekLink>
        </li>
      ))}
    </ul>
  );
}
