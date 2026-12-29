import { seasonLabel } from '../domain/competitions';
import { routeHash } from '../domain/routes';
import type { RankLine, RankPoint } from '../domain/rankChart';
import { useI18n } from '../i18n/context';
import { PlayerDot } from '../ui/Badges';
import { Go } from '../ui/Go';
import styles from './Details.module.css';

interface Props {
  line: RankLine;
  point: RankPoint;
  /** With the way to the season's page. */
  link: boolean;
}

/** One result on the chart in words: whose, when and what. */
export function Details({ line, point, link }: Props) {
  const { t, name } = useI18n();
  const { season, rank, field, points } = point;
  return (
    <>
      <div className={styles.tipName}>
        <PlayerDot player={line.player} />
        {name(line.player)}
      </div>
      <div className={styles.tipLine}>
        {t.competitionShort[season.competition]}{' '}
        <span className="num">{seasonLabel(season.year, season.competition)}</span>
      </div>
      <div className="num">
        {t.rankValue(rank)} / {field}
        {points !== null && ` · ${t.pointsValue(points)}`}
      </div>
      {link && (
        <a className={styles.tipLink} href={routeHash({ name: 'season', id: season.id })}>
          {t.toSeason}
          <Go />
        </a>
      )}
    </>
  );
}
