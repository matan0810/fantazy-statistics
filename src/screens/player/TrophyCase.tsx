import { seasonLabel } from '../../domain/competitions';
import { routeHash } from '../../domain/routes';
import type { HistoryEntry } from '../../domain/stats';
import { useI18n } from '../../i18n/context';
import { TROPHY } from '../../ui/art';
import styles from './TrophyCase.module.css';

/** A trophy on the shelf for every title, newest first. Each opens its season. */
export function TrophyCase({ history }: { history: HistoryEntry[] }) {
  const { t } = useI18n();
  const titles = history.filter((h) => h.result.rank === 1);
  if (!titles.length) return <p className={styles.empty}>{t.noTrophies}</p>;
  return (
    <ul className={styles.shelf}>
      {titles.map(({ season, result }) => (
        <li key={season.id}>
          <a href={routeHash({ name: 'season', id: season.id })}>
            <img src={TROPHY[season.competition]} width={520} height={585} alt="" loading="lazy" />
            <span className={styles.caption}>
              {t.competition[season.competition]} {seasonLabel(season.year, season.competition)}
              <span className={styles.team}>{result.team ?? ' '}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
