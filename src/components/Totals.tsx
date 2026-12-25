import type { Career } from '../domain/stats';
import { useI18n } from '../i18n/context';
import { MetalDot } from '../ui/Badges';
import styles from './Totals.module.css';

/** What a player won, in figures: titles, second and third places, and seasons played. */
export function Totals({ career: c }: { career: Career }) {
  const { t } = useI18n();
  const medals = [
    { rank: 1, count: c.titles, label: t.titles },
    { rank: 2, count: c.seconds, label: t.seconds },
    { rank: 3, count: c.thirds, label: t.thirds },
  ] as const;
  return (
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
  );
}
