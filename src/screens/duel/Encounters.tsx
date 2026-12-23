import { seasonLabel } from '../../domain/competitions';
import type { Encounter } from '../../domain/duel';
import { routeHash } from '../../domain/routes';
import { useI18n } from '../../i18n/context';
import { Go } from '../../ui/Go';
import styles from './Encounters.module.css';

/** The seasons two players shared, newest first: each one's place and points on their side. */
export function Encounters({ list }: { list: Encounter[] }) {
  const { t, name } = useI18n();
  return (
    <ul className={styles.list}>
      {list.map(({ season, places, winner }) => (
        <li key={season.id}>
          <a className={`${styles.row} lit`} href={routeHash({ name: 'season', id: season.id })}>
            {places.map(({ player, result }, i) => (
              <span
                key={player.id}
                className={styles.side}
                data-won={i === winner ? '' : undefined}
              >
                <span className="visually-hidden">{name(player)}</span>
                <span className={styles.place}>{t.rankValue(result.rank ?? 0)}</span>
                {result.points !== null && (
                  <span className={`${styles.points} num`}>{t.pointsValue(result.points)}</span>
                )}
              </span>
            ))}
            <span className={styles.season}>
              {t.competition[season.competition]}
              <span className="num">{seasonLabel(season.year, season.competition)}</span>
            </span>
            <Go />
          </a>
        </li>
      ))}
    </ul>
  );
}
