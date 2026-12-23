import { useI18n } from '../../i18n/context';
import { Go } from '../../ui/Go';
import styles from './RecordFeature.module.css';
import type { RecordCardData } from './recordCards';

/** Two records given room of their own: the figure large, then the story. */
export function RecordFeatures({ cards }: { cards: RecordCardData[] }) {
  const { name } = useI18n();
  if (!cards.length) return null;
  return (
    <div className={styles.features}>
      {cards.map((c) => (
        <a key={c.id} className={`${styles.feature} lit`} href={c.href}>
          <span className={`${styles.value} num`}>
            <bdi dir="ltr">{c.value}</bdi>
          </span>
          <span className={styles.label}>
            {c.label} <Go />
          </span>
          <span className={styles.sub}>
            {name(c.player)} · {c.sub}
          </span>
        </a>
      ))}
    </div>
  );
}
