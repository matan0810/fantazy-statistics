import { MEDAL_KINDS, type Career } from '../domain/career';
import { useI18n } from '../i18n/context';
import { MetalDot } from '../ui/MetalDot';
import styles from './Totals.module.css';

/** What a player won, in figures: titles, second and third places, and seasons played. */
export function Totals({ career: c }: { career: Career }) {
  const { t } = useI18n();
  return (
    <dl className={styles.totals}>
      {MEDAL_KINDS.map((m) => (
        <div key={m.key}>
          <dd className="num">{c[m.key]}</dd>
          <dt>
            <MetalDot rank={m.rank} />
            {t[m.key]}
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
