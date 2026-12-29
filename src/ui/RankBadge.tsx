import { useI18n } from '../i18n/context';
import styles from './Badges.module.css';

/** Finishing position, as a quiet figure beside the player it belongs to. */
export function RankBadge({ rank }: { rank: number | null }) {
  const { t } = useI18n();
  return (
    <span
      className={`${styles.rank} num`}
      title={rank === null ? t.unknownRank : t.rankValue(rank)}
    >
      {rank ?? '–'}
    </span>
  );
}
