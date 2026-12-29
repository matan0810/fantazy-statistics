import { useI18n } from '../../i18n/context';
import { PeekLink } from '../../peek/PeekLink';
import { Medal } from '../../ui/Medal';
import styles from './Plaques.module.css';
import type { RecordCardData } from './recordCards';

/** The records of a chapter, all of one size: whoever holds one is as large as the next. */
export function Plaques({ cards }: { cards: RecordCardData[] }) {
  const { t, name } = useI18n();
  return (
    <ul className={styles.wall}>
      {cards.map((c) => {
        const holders = [c.player, ...(c.others ?? [])];
        return (
          <li key={c.id}>
            <PeekLink className={`${styles.plaque} lit`} href={c.href}>
              <span className={styles.medals}>
                {holders.map((p) => (
                  <Medal key={p.id} player={p} size={64} />
                ))}
              </span>
              <span className={styles.label}>{c.label}</span>
              <span className={styles.who}>{t.listed(holders.map(name))}</span>
              <span className={`${styles.value} num`}>
                {/* A sign stays in front of its figure in Hebrew too. */}
                <bdi dir="ltr">{c.value}</bdi>
              </span>
              <span className={styles.sub}>{c.sub}</span>
            </PeekLink>
          </li>
        );
      })}
    </ul>
  );
}
