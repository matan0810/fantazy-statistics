import type { Player, Season } from '../../shared/types';
import { Totals } from '../components/Totals';
import { seasonLabel } from '../domain/competitions';
import { career as careerOf } from '../domain/stats';
import { useI18n } from '../i18n/context';
import { isolate } from '../i18n/isolate';
import { useLeague } from '../league';
import { Medal } from '../ui/Medal';
import styles from './Peek.module.css';

/** A player's medal, what they did in the season the reader is looking at, and what they won. */
export function PlayerPeek({ player, season }: { player: Player; season?: Season | undefined }) {
  const { t } = useI18n();
  const league = useLeague();
  const career = careerOf(league, player);
  const here = season && career.history.find((h) => h.season.id === season.id);
  const first = career.history.at(-1)?.season;
  const about = here
    ? [
        here.result.rank === null ? t.unknownRank : t.rankValue(here.result.rank),
        here.result.points !== null && t.pointsValue(here.result.points),
      ]
    : [first ? t.memberSince(seasonLabel(first.year, first.competition)) : t.newcomer];
  return (
    <>
      <div className={styles.who}>
        <Medal player={player} size={84} />
        <div>
          {here && (
            <p className={styles.season}>
              {t.competitionShort[here.season.competition]}{' '}
              <span className="num">{seasonLabel(here.season.year, here.season.competition)}</span>
            </p>
          )}
          <p className={here ? styles.place : styles.quiet}>{about.filter(Boolean).join(' · ')}</p>
          {here?.result.team && <p className={styles.quiet}>{isolate(here.result.team)}</p>}
        </div>
      </div>
      {career.appearances > 0 && <Totals career={career} />}
    </>
  );
}
