import { useI18n } from '../../i18n/context';
import { useArt } from '../../ui/art';
import { Go } from '../../ui/Go';
import { Medal } from '../../ui/Medal';
import styles from './RecordHero.module.css';
import type { RecordCardData } from './recordCards';

/** The page's opening: its title, and the record of records beside the trophy. */
export function RecordHero({ card }: { card: RecordCardData | undefined }) {
  const { t, name } = useI18n();
  const { trophy } = useArt();
  return (
    <header className={styles.hero}>
      <img className={styles.trophy} src={trophy.ucl} width={640} height={720} alt="" />
      <h1 className={styles.title}>{t.recordsTitle}</h1>
      {card && (
        <a className={styles.record} href={card.href}>
          <span className={`${styles.value} num`}>{card.value}</span>
          <span className={styles.label}>{card.label}</span>
          <span className={styles.who}>
            <Medal player={card.player} size={56} />
            {name(card.player)}
            <Go />
          </span>
        </a>
      )}
    </header>
  );
}
