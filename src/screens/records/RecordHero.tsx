import { useI18n } from '../../i18n/context';
import { useArt } from '../../ui/art';
import { Go } from '../../ui/Go';
import { Medal } from '../../ui/Medal';
import styles from './RecordHero.module.css';
import type { RecordCardData } from './recordCards';
import { PeekLink } from '../../peek/PeekLink';

/** The record of records: its figure large, beside the trophy. */
export function RecordHero({ card }: { card: RecordCardData }) {
  const { name } = useI18n();
  const { trophy } = useArt();
  return (
    <PeekLink className={`${styles.hero} shine`} href={card.href}>
      <span className={styles.record}>
        <span className={`${styles.value} num`}>{card.value}</span>
        <span className={styles.label}>{card.label}</span>
        <span className={styles.who}>
          <Medal player={card.player} size={44} />
          {name(card.player)}
          <Go />
        </span>
      </span>
      <span className={`${styles.trophy} metal`}>
        <img src={trophy.ucl} width={640} height={720} alt="" />
      </span>
    </PeekLink>
  );
}
