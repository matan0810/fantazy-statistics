import { seasonLabel } from '../domain/competitions';
import { routeHash } from '../domain/routes';
import type { ChampionEntry } from '../domain/stats';
import { useI18n } from '../i18n/context';
import { useArt } from '../ui/art';
import styles from './ChampionCup.module.css';
import { PeekLink } from '../peek/PeekLink';

/** A season's champion under the trophy they won, linking to the season. */
export function ChampionCup({ entry }: { entry: ChampionEntry }) {
  const { t, name } = useI18n();
  const { trophy } = useArt();
  const { season, champion, margin } = entry;
  const { points, team } = champion.result;
  return (
    <PeekLink className={`${styles.cup} shine`} href={routeHash({ name: 'season', id: season.id })}>
      <span className="metal">
        <img src={trophy[season.competition]} width={520} height={585} alt="" loading="lazy" />
      </span>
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
