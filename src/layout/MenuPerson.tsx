import type { Player } from '../../shared/types';
import { routeHash } from '../domain/routes';
import { useI18n } from '../i18n/context';
import { Go } from '../ui/Go';
import { PersonIcon } from '../ui/icons';
import { Medal } from '../ui/Medal';
import styles from './SiteMenu.module.css';

/** Whose menu it is, and the way to their medal: one line at its head. */
export function MenuPerson({ player, onOpen }: { player: Player | undefined; onOpen: () => void }) {
  const { t, name } = useI18n();
  return (
    <a
      className={`${styles.page} ${styles.person}`}
      href={routeHash({ name: 'my-medal' })}
      onClick={onOpen}
    >
      {player ? <Medal player={player} size={46} /> : <PersonIcon />}
      <span className={styles.who}>
        {player && <span className={styles.whoName}>{name(player)}</span>}
        <span>{t.mine.title}</span>
      </span>
      <Go />
    </a>
  );
}
