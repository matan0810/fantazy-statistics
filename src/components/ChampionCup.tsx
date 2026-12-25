import { seasonLabel } from '../domain/competitions';
import { routeHash } from '../domain/routes';
import type { ChampionEntry } from '../domain/stats';
import { useI18n } from '../i18n/context';
import styles from './ChampionCup.module.css';
import { TurningTrophy } from './TurningTrophy';
import { PeekLink } from '../peek/PeekLink';

/** A season's champion under the trophy they won, linking to the season. */
export function ChampionCup({ entry }: { entry: ChampionEntry }) {
  const { t, name } = useI18n();
  const { season, champion, margin } = entry;
  const { points, team } = champion.result;
  return (
    // Not draggable: the browser would carry the link away instead of turning the trophy.
    <PeekLink
      className={`${styles.cup} shine`}
      href={routeHash({ name: 'season', id: season.id })}
      draggable={false}
    >
      <TurningTrophy competition={season.competition} />
      <span className={styles.season}>
        {t.competition[season.competition]} {seasonLabel(season.year, season.competition)}
      </span>
      <span className={styles.name}>{name(champion.player)}</span>
      <span className={styles.team}>{team ?? ' '}</span>
      <span className={styles.points}>
        {points === null ? (
          t.pointsLost
        ) : (
          <>
            <b className="num">{points}</b> {t.pointsShort}
            {margin !== null && `, ${t.aheadOfSecond(margin)}`}
          </>
        )}
      </span>
    </PeekLink>
  );
}
