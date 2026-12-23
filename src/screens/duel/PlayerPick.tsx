import type { Player } from '../../../shared/types';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import { DownIcon } from '../../ui/icons';
import { Medal } from '../../ui/Medal';
import styles from './PlayerPick.module.css';

interface Props {
  player: Player;
  label: string;
  onPick: (id: number) => void;
}

/** A player's medal and name; pressing them opens the browser's own list of players. */
export function PlayerPick({ player, label, onPick }: Props) {
  const { name } = useI18n();
  const league = useLeague();
  return (
    <label className={`${styles.pick} shine`}>
      <span className={`${styles.medal} metal`}>
        <Medal player={player} size={150} />
      </span>
      <span className={styles.name}>
        {name(player)}
        <DownIcon />
      </span>
      <select aria-label={label} value={player.id} onChange={(e) => onPick(Number(e.target.value))}>
        {league.players.map((p) => (
          <option key={p.id} value={p.id}>
            {name(p)}
          </option>
        ))}
      </select>
    </label>
  );
}
