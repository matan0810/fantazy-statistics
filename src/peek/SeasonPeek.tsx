import type { Season } from '../../shared/types';
import { seasonLabel } from '../domain/competitions';
import { standings } from '../domain/stats';
import { useI18n } from '../i18n/context';
import { isolate } from '../i18n/isolate';
import { useLeague } from '../league';
import { RankBadge } from '../ui/RankBadge';
import { Medal } from '../ui/Medal';
import styles from './Peek.module.css';

/** A season's first three, and the player whose page the reader is on wherever they finished. */
export function SeasonPeek({ season, players }: { season: Season; players: readonly number[] }) {
  const { t, name } = useI18n();
  const league = useLeague();
  const rows = standings(league, season).filter(
    (p) => (p.result.rank !== null && p.result.rank <= 3) || players.includes(p.player.id),
  );
  return (
    <>
      <div className={styles.who}>
        <p className={styles.season}>{t.competition[season.competition]}</p>
        <h2 className="num">{seasonLabel(season.year, season.competition)}</h2>
      </div>
      <ol className={styles.table}>
        {rows.map(({ player, result }) => (
          <li key={player.id} data-here={players.includes(player.id) ? '' : undefined}>
            <RankBadge rank={result.rank} />
            <Medal player={player} size={40} />
            <span className={styles.text}>
              <span>{name(player)}</span>
              <span className={styles.quiet}>{isolate(result.team ?? t.noTeamName)}</span>
            </span>
            <span className={`${styles.points} num`}>{result.points ?? '–'}</span>
          </li>
        ))}
      </ol>
    </>
  );
}
