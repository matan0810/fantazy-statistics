import { useI18n } from '../../i18n/context';
import { Go } from '../../ui/Go';
import { Medal } from '../../ui/Medal';
import styles from './RecordChapter.module.css';
import type { RecordCardData } from './recordCards';

/** A few related records under one heading; each row links to where the record was set. */
export function RecordChapter({ title, cards }: { title: string; cards: RecordCardData[] }) {
  const { name } = useI18n();
  if (!cards.length) return null;
  return (
    <section>
      <h2 className={styles.title}>{title}</h2>
      <ul className={styles.list}>
        {cards.map((c) => (
          <li key={c.id}>
            <a className={`${styles.row} lit`} href={c.href}>
              <Medal player={c.player} size={48} />
              <span className={styles.text}>
                <span className={styles.label}>{c.label}</span>
                <span className={styles.sub}>
                  {name(c.player)} · {c.sub}
                </span>
              </span>
              <span className={`${styles.value} num`}>
                {c.signed ? <bdi dir="ltr">{c.value}</bdi> : c.value}
              </span>
              <Go />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
