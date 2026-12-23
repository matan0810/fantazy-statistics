import { seasonLabel } from '../../domain/competitions';
import type { Career } from '../../domain/stats';
import { useI18n } from '../../i18n/context';
import { MetalDot } from '../../ui/Badges';
import { Medal } from '../../ui/Medal';
import styles from '../Player.module.css';
import { BragCard } from './BragCard';

/** The opening of a player's page: medal, name, places won, and the card to show off with. */
export function PlayerHead({ career: c }: { career: Career }) {
  const { t, name } = useI18n();
  const rate = c.appearances ? Math.round((c.podiums / c.appearances) * 100) : 0;
  const first = c.history.at(-1)?.season;
  const medals = [
    { rank: 1, count: c.titles, label: t.titles },
    { rank: 2, count: c.seconds, label: t.seconds },
    { rank: 3, count: c.thirds, label: t.thirds },
  ] as const;

  return (
    <header className={styles.hero}>
      <div className={styles.id}>
        <Medal player={c.player} size={132} />
        <div>
          <h1 className={styles.name}>{name(c.player)}</h1>
          {first && (
            <p className={styles.since}>
              {t.memberSince(seasonLabel(first.year, first.competition))}
            </p>
          )}
        </div>
      </div>
      <div className={styles.record}>
        <dl className={styles.totals}>
          {medals.map((m) => (
            <div key={m.rank}>
              <dd className="num">{m.count}</dd>
              <dt>
                <MetalDot rank={m.rank} />
                {m.label}
              </dt>
            </div>
          ))}
          <div>
            <dd className="num">{c.appearances}</dd>
            <dt>{t.seasons}</dt>
          </div>
        </dl>
        {c.podiums > 0 && <p className={styles.since}>{t.podiumShare(c.podiums, rate)}</p>}
        <div className={styles.brag}>
          <BragCard player={c.player} />
        </div>
      </div>
    </header>
  );
}
