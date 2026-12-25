import type { Player, Season } from '../../shared/types';
import { seasonLabel } from '../domain/competitions';
import { career as careerOf } from '../domain/stats';
import { useI18n } from '../i18n/context';
import { isolate } from '../i18n/isolate';
import { useLeague } from '../league';
import { MetalDot } from '../ui/Badges';
import { Medal } from '../ui/Medal';
import styles from './Peek.module.css';

/** A player's medal, what they did in the season the reader is looking at, and what they won. */
export function PlayerPeek({ player, season }: { player: Player; season?: Season | undefined }) {
  const { t, name } = useI18n();
  const league = useLeague();
  const career = careerOf(league, player);
  const here = season && career.history.find((h) => h.season.id === season.id);
  const first = career.history.at(-1)?.season;
  const place = here && [
    here.result.rank === null ? t.unknownRank : t.rankValue(here.result.rank),
    here.result.points !== null && t.pointsValue(here.result.points),
  ];
  // Whoever has no medal yet is told by their best place, not by three noughts.
  const figures =
    career.podiums > 0
      ? ([
          { rank: 1, value: career.titles, label: t.titles },
          { rank: 2, value: career.seconds, label: t.seconds },
          { rank: 3, value: career.thirds, label: t.thirds },
        ] as const)
      : [
          { value: career.appearances, label: t.seasons },
          { value: career.bestRank ?? '–', label: t.bestPlace },
        ];
  return (
    <>
      <div className={styles.who}>
        <Medal player={player} size={112} />
        <h2>{name(player)}</h2>
        {here ? (
          <>
            <p className={styles.season}>
              {t.competitionShort[here.season.competition]}{' '}
              <span className="num">{seasonLabel(here.season.year, here.season.competition)}</span>
            </p>
            <p className={styles.place}>{place?.filter(Boolean).join(' · ')}</p>
            {here.result.team && <p className={styles.quiet}>{isolate(here.result.team)}</p>}
          </>
        ) : (
          <p className={styles.quiet}>
            {first ? t.memberSince(seasonLabel(first.year, first.competition)) : t.newcomer}
          </p>
        )}
      </div>
      {career.appearances > 0 && (
        <dl className={styles.figures}>
          {figures.map((f) => (
            <div key={f.label} data-none={f.value === 0 ? '' : undefined}>
              <dd className="num">{f.value}</dd>
              <dt>
                {'rank' in f && <MetalDot rank={f.rank} />}
                {f.label}
              </dt>
            </div>
          ))}
        </dl>
      )}
    </>
  );
}
