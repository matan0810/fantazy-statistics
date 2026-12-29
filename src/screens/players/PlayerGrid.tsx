import { routeHash } from '../../domain/routes';
import type { Career } from '../../domain/career';
import { useI18n } from '../../i18n/context';
import { Medal } from '../../ui/Medal';
import styles from './PlayerGrid.module.css';

/** Every player's medal, three in a row, in the order of the medal table. */
export function PlayerGrid({ table }: { table: Career[] }) {
  const { t, name } = useI18n();
  return (
    <ul className={styles.grid}>
      {table.map(({ player, titles }) => (
        <li key={player.id}>
          <a
            className={`${styles.player} shine`}
            href={routeHash({ name: 'player', id: player.id })}
          >
            <span className={`${styles.medal} metal`}>
              <Medal player={player} size={150} />
            </span>
            <span className={styles.name}>{name(player)}</span>
            <span className={styles.titles}>{titles ? t.titleCount(titles) : t.noTitle}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
