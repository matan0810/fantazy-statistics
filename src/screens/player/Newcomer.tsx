import type { Player } from '../../../shared/types';
import { useI18n } from '../../i18n/context';
import { Medal } from '../../ui/Medal';
import styles from '../Player.module.css';

/** The page of a player whose first season is still ahead: nothing to count, only who they are. */
export function Newcomer({ player }: { player: Player }) {
  const { t, name } = useI18n();
  return (
    <header className={styles.hero}>
      <div className={styles.id}>
        <Medal player={player} size={132} />
        <div>
          <h1 className={styles.name}>{name(player)}</h1>
          <p className={styles.since}>{t.newcomer}</p>
        </div>
      </div>
    </header>
  );
}
